"""
05_ai_layer.py: AI layer (course sessions S7 and S9, "innovation" criterion).

Run from the project root:
    .venv/bin/python python/05_ai_layer.py

Steps
1. Transformer sentiment (RoBERTa trained on tweets, cardiffnlp/twitter-roberta-base-sentiment-latest)
   on all post-Covid Economy reviews + a stratified sample of 2,000 pre-Covid Economy reviews.
   Long reviews: keep the first 255 and the last 255 tokens (start + end).
   Disk cache (outputs/ai/cache/): the script resumes where it stopped.
2. Validation against a PROXY (the overall rating: <= 4 negative, 5-6 neutral, >= 7 positive), not against manual
   coding. Comparison: transformer, VADER lexicon, TF-IDF logistic regression (5-fold cross-validation).
3. Text / rating divergences (rating <= 3 but very positive text, rating >= 8 but very negative text).
4. Aspect mentions via explicit term dictionaries (no model).
5. 200 dpi PNG figures for 16:9 slides.

Outputs: outputs/ai/*.csv, outputs/ai/METHOD.md, outputs/ai/READING.md, outputs/ai/figures/*.png
"""

import json
import os
import re
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 42
np.random.seed(SEED)

ROOT = Path(".")
DATA = ROOT / "data" / "clean" / "reviews.csv"
OUT = ROOT / "outputs" / "ai"
CACHE = OUT / "cache"
FIG = OUT / "figures"
for p in (OUT, CACHE, FIG):
    p.mkdir(parents=True, exist_ok=True)

MODEL_PRIMARY = "cardiffnlp/twitter-roberta-base-sentiment-latest"
MODEL_FALLBACK = "distilbert-base-uncased-finetuned-sst-2-english"  # binary, used only if the first fails
N_PRE_SAMPLE = 2000
MAX_TOKENS = 512
HEAD_TOKENS = 255
TAIL_TOKENS = 255
BATCH_SIZE = 16
CHUNK = 64  # number of reviews between two cache writes
# Strong divergence: the class opposite to the rating is the majority one (probability >= 0.5). With 0.80 only
# 9 cases remain (and none in the low rating / positive text direction): the strict threshold is kept in column strict_080.
DIV_THRESHOLD = 0.50

COL_WIZZ = "#C6007E"
COL_LOW = "#2A6F97"
COL_NET = "#8A8F98"
GROUP_COLORS = {"focal": COL_WIZZ, "low_cost": COL_LOW, "network": COL_NET}
GROUP_LABELS = {"focal": "Wizz Air", "low_cost": "Low-cost", "network": "Network carriers"}
CLASSES = ["negative", "neutral", "positive"]
CLASS_EN = {"negative": "Negative", "neutral": "Neutral", "positive": "Positive"}


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def rating_class(r):
    if r <= 4:
        return "negative"
    if r <= 6:
        return "neutral"
    return "positive"


# ---------------------------------------------------------------------------
# 0. Data and sample
# ---------------------------------------------------------------------------
def load_sample():
    df = pd.read_csv(DATA)
    df = df[(df["cabin"] == "Economy") & df["text"].notna() & df["overall_rating"].notna() & df["period"].notna()].copy()
    df["title"] = df["title"].fillna("")
    df["doc"] = (df["title"].str.strip() + ". " + df["text"].str.strip()).str.strip(". ")
    df["ref_class"] = df["overall_rating"].apply(rating_class)

    sample_path = CACHE / "sample_ids.csv"
    if sample_path.exists():
        ids = pd.read_csv(sample_path)
        return df[df["review_id"].isin(ids["review_id"])].copy()

    post = df[df["period"] == "post_covid"]
    pre = df[df["period"] == "pre_covid"].copy()
    # Strata: airline x rating class, proportional allocation
    pre["strata"] = pre["airline"] + "|" + pre["ref_class"]
    rng = np.random.default_rng(SEED)
    frac = N_PRE_SAMPLE / len(pre)
    parts = []
    for _, g in pre.groupby("strata"):
        k = int(round(len(g) * frac))
        if k > 0:
            parts.append(g.sample(n=min(k, len(g)), random_state=int(rng.integers(1e9))))
    pre_s = pd.concat(parts)
    # exact adjustment to N_PRE_SAMPLE
    if len(pre_s) > N_PRE_SAMPLE:
        pre_s = pre_s.sample(n=N_PRE_SAMPLE, random_state=SEED)
    elif len(pre_s) < N_PRE_SAMPLE:
        extra = pre.drop(pre_s.index).sample(n=N_PRE_SAMPLE - len(pre_s), random_state=SEED)
        pre_s = pd.concat([pre_s, extra])
    sample = pd.concat([post, pre_s.drop(columns="strata")])
    sample[["review_id", "period"]].to_csv(sample_path, index=False)
    return sample.copy()


# ---------------------------------------------------------------------------
# 1. Transformer sentiment with cache
# ---------------------------------------------------------------------------
def run_transformer(sample):
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer

    torch.manual_seed(SEED)
    cache_file = CACHE / "sentiment_cache.csv"
    meta_file = CACHE / "model_meta.json"

    model_name = MODEL_PRIMARY
    if meta_file.exists():
        model_name = json.loads(meta_file.read_text())["model"]
    try:
        tok = AutoTokenizer.from_pretrained(model_name)
        model = AutoModelForSequenceClassification.from_pretrained(model_name)
    except Exception as e:  # documented fallback
        log(f"Failed to load {model_name} ({e}); falling back to {MODEL_FALLBACK}")
        model_name = MODEL_FALLBACK
        if cache_file.exists():
            cache_file.unlink()
        tok = AutoTokenizer.from_pretrained(model_name)
        model = AutoModelForSequenceClassification.from_pretrained(model_name)

    device = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device).eval()
    id2label = {int(k): v.lower() for k, v in model.config.id2label.items()}

    done = pd.read_csv(cache_file) if cache_file.exists() else pd.DataFrame(columns=["review_id"])
    todo = sample[~sample["review_id"].isin(done["review_id"])].copy()
    log(f"Model {model_name} on {device}; {len(done)} reviews cached, {len(todo)} to process")

    meta = {"model": model_name, "device": device, "head_tokens": HEAD_TOKENS, "tail_tokens": TAIL_TOKENS}
    if meta_file.exists():
        meta.update({k: v for k, v in json.loads(meta_file.read_text()).items() if k in ("seconds", "n_truncated")})
    meta.setdefault("seconds", 0.0)
    meta.setdefault("n_truncated", 0)

    if len(todo):
        # tokenisation without truncation, then head + tail for long reviews
        enc = tok(todo["doc"].tolist(), add_special_tokens=False, truncation=False)["input_ids"]
        n_trunc = 0
        ids = []
        for x in enc:
            if len(x) > MAX_TOKENS - 2:
                x = x[:HEAD_TOKENS] + x[-TAIL_TOKENS:]
                n_trunc += 1
            ids.append([tok.cls_token_id] + x + [tok.sep_token_id])
        todo["_ids"] = ids
        todo["_len"] = [len(x) for x in ids]
        todo = todo.sort_values("_len")  # batches of similar lengths = less padding
        meta["n_truncated"] += n_trunc

        t0 = time.time()
        rows_all = list(zip(todo["review_id"], todo["_ids"]))
        for c0 in range(0, len(rows_all), CHUNK):
            chunk = rows_all[c0:c0 + CHUNK]
            out_rows = []
            for b0 in range(0, len(chunk), BATCH_SIZE):
                batch = chunk[b0:b0 + BATCH_SIZE]
                padded = tok.pad({"input_ids": [b[1] for b in batch]}, return_tensors="pt")
                with torch.no_grad():
                    logits = model(input_ids=padded["input_ids"].to(device),
                                   attention_mask=padded["attention_mask"].to(device)).logits
                probs = torch.softmax(logits.float(), dim=-1).cpu().numpy()
                for (rid, _), p in zip(batch, probs):
                    pr = {id2label[i]: float(p[i]) for i in range(len(p))}
                    out_rows.append({"review_id": rid,
                                     "p_neg": pr.get("negative", 0.0),
                                     "p_neu": pr.get("neutral", 0.0),
                                     "p_pos": pr.get("positive", 0.0)})
            pd.DataFrame(out_rows).to_csv(cache_file, mode="a", header=not cache_file.exists(), index=False)
            meta["seconds"] += time.time() - t0
            t0 = time.time()
            meta_file.write_text(json.dumps(meta, indent=2))
            log(f"  {min(c0 + CHUNK, len(rows_all))}/{len(rows_all)} reviews processed")

    meta_file.write_text(json.dumps(meta, indent=2))
    res = pd.read_csv(cache_file).drop_duplicates("review_id", keep="last")
    res = res[res["review_id"].isin(sample["review_id"])]
    probs = res[["p_neg", "p_neu", "p_pos"]].to_numpy()
    res["label"] = np.array(CLASSES)[probs.argmax(1)]
    res["score"] = probs.max(1)
    res = res[["review_id", "label", "score", "p_neg", "p_neu", "p_pos"]]
    res.to_csv(OUT / "sentiment_transformer.csv", index=False, float_format="%.4f")
    return res, meta


# ---------------------------------------------------------------------------
# 2. Validation (against the rating proxy)
# ---------------------------------------------------------------------------
def metrics(y_true, y_pred, cont, rating):
    from scipy.stats import spearmanr
    from sklearn.metrics import accuracy_score, cohen_kappa_score, f1_score
    return {
        "n": len(y_true),
        "accuracy": accuracy_score(y_true, y_pred),
        "macro_f1": f1_score(y_true, y_pred, average="macro", labels=CLASSES, zero_division=0),
        "kappa": cohen_kappa_score(y_true, y_pred, labels=CLASSES),
        "spearman_with_rating": spearmanr(cont, rating).correlation,
    }


def validate(df):
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import StratifiedKFold, cross_val_predict
    from sklearn.pipeline import make_pipeline
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

    df = df.copy()
    # Transformer: continuous = p_pos - p_neg
    df["tr_label"] = df["label"]
    df["tr_cont"] = df["p_pos"] - df["p_neg"]

    # VADER (lexicon): usual +-0.05 thresholds on the compound score
    vader_path = CACHE / "vader.csv"
    if vader_path.exists():
        v = pd.read_csv(vader_path)
    else:
        sia = SentimentIntensityAnalyzer()
        v = pd.DataFrame({"review_id": df["review_id"],
                          "vader_compound": [sia.polarity_scores(t)["compound"] for t in df["doc"]]})
        v.to_csv(vader_path, index=False)
    df = df.merge(v, on="review_id", how="left")
    df["vader_label"] = np.where(df["vader_compound"] >= 0.05, "positive",
                                 np.where(df["vader_compound"] <= -0.05, "negative", "neutral"))

    # TF-IDF + logistic regression, out-of-fold predictions (5 stratified folds)
    pipe = make_pipeline(
        TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, stop_words="english"),
        LogisticRegression(max_iter=2000, class_weight="balanced", random_state=SEED),
    )
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    proba = cross_val_predict(pipe, df["doc"], df["ref_class"], cv=skf, method="predict_proba")
    classes_sorted = sorted(CLASSES)  # sklearn alphabetical order = negative, neutral, positive
    df["lr_label"] = np.array(classes_sorted)[proba.argmax(1)]
    df["lr_cont"] = proba[:, 2] - proba[:, 0]

    methods = {
        "transformer_roberta": ("tr_label", "tr_cont"),
        "lexicon_vader": ("vader_label", "vader_compound"),
        "tfidf_logreg_cv5": ("lr_label", "lr_cont"),
    }
    rows, rows_g = [], []
    for m, (lab, cont) in methods.items():
        rows.append({"method": m, **metrics(df["ref_class"], df[lab], df[cont], df["overall_rating"])})
        for per in ["all", "post_covid", "pre_covid"]:
            sub_p = df if per == "all" else df[df["period"] == per]
            for g in ["focal", "low_cost", "network"]:
                s = sub_p[sub_p["group"] == g]
                rows_g.append({"method": m, "period": per, "group": g,
                               **metrics(s["ref_class"], s[lab], s[cont], s["overall_rating"])})
    val = pd.DataFrame(rows)
    val.to_csv(OUT / "validation.csv", index=False, float_format="%.4f")
    valg = pd.DataFrame(rows_g)
    valg.to_csv(OUT / "validation_by_group.csv", index=False, float_format="%.4f")
    df[["review_id", "vader_compound", "vader_label", "lr_label", "lr_cont"]].to_csv(
        CACHE / "baseline_predictions.csv", index=False, float_format="%.4f")
    return df, val, valg


# ---------------------------------------------------------------------------
# 3. Text / rating divergences
# ---------------------------------------------------------------------------
NAME_PATTERNS = [
    # remove any first names/surnames cited after usual phrases (named staff)
    (re.compile(r"\b(Mr|Mrs|Ms|Miss|Dr)\.?\s+[A-Z][a-z]+"), r"\1 [name]"),
    (re.compile(r"\b(named|called)\s+[A-Z][a-z]+"), r"\1 [name]"),
]


def anonymise(t):
    for pat, rep in NAME_PATTERNS:
        t = pat.sub(rep, t)
    return t


def excerpt(t, n=300):
    t = anonymise(re.sub(r"\s+", " ", str(t)).strip())
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + " ..."


def divergences(df):
    lo = df[(df["overall_rating"] <= 3) & (df["p_pos"] >= DIV_THRESHOLD)].assign(divergence_type="low_rating_positive_text")
    hi = df[(df["overall_rating"] >= 8) & (df["p_neg"] >= DIV_THRESHOLD)].assign(divergence_type="high_rating_negative_text")
    d = pd.concat([lo, hi])
    d["strength"] = np.where(d["divergence_type"] == "low_rating_positive_text", d["p_pos"], d["p_neg"])
    d["strict_080"] = d["strength"] >= 0.80
    d["excerpt_start"] = d["text"].apply(excerpt)
    d["excerpt_end"] = d["text"].apply(lambda t: excerpt(str(t)[-300:], 300))
    d["_o"] = d["divergence_type"].str.startswith("high").astype(int)
    d = d.sort_values(["_o", "strength"], ascending=[True, False], kind="stable").drop(columns="_o")
    cols = ["review_id", "airline", "group", "period", "overall_rating", "recommended", "label",
            "p_neg", "p_neu", "p_pos", "vader_compound", "divergence_type", "strength", "strict_080", "title", "excerpt_start", "excerpt_end"]
    d[cols].to_csv(OUT / "divergences.csv", index=False, float_format="%.3f")
    return d


# ---------------------------------------------------------------------------
# 4. Aspects via dictionaries
# ---------------------------------------------------------------------------
ASPECTS = {
    "cancellations and delays": [
        r"cancel\w*", r"delay\w*", r"hours? late", r"late departure", r"departed late", r"reschedul\w*",
        r"divert\w*", r"missed (?:my |our |the )?connection", r"stranded",
    ],
    "refunds and complaints": [
        r"refund\w*", r"compensat\w*", r"claims?", r"claimed", r"vouchers?", r"eu ?261", r"chargeback",
        r"complain\w*", r"complaints?", r"reimburs\w*",
    ],
    "baggage and fees": [
        r"bags?", r"baggage", r"luggage", r"suitcases?", r"carry[- ]on", r"hand luggage", r"fees?",
        r"surcharge\w*", r"pay(?:ed)? extra", r"paid extra", r"extra charges?", r"charged", r"fined",
    ],
    "staff and customer service": [
        r"staff", r"crew", r"(?:flight )?attendants?", r"stewardess\w*", r"stewards?", r"customer servic\w*",
        r"call (?:centre|center)", r"rude", r"friendly", r"helpful", r"unhelpful", r"polite", r"impolite",
        r"agents?",
    ],
    "boarding and airport": [
        r"boarding", r"boarded", r"gates?", r"queu\w*", r"check[- ]in", r"security", r"terminal",
        r"airport", r"shuttle bus", r"boarding pass\w*",
    ],
    "comfort and seat": [
        r"seats?", r"seating", r"leg ?room", r"comfort\w*", r"uncomfortable", r"cramped", r"reclin\w*",
        r"knees?", r"narrow",
    ],
    "price and value for money": [
        r"prices?", r"priced", r"cheap\w*", r"fares?", r"value for money", r"good value", r"expensive",
        r"affordable", r"bargain", r"overpriced", r"worth the money", r"low cost",
    ],
    "punctuality": [
        r"on time", r"punctual\w*", r"ahead of schedule", r"on schedule", r"arrived early", r"landed early",
        r"minutes early", r"early arrival",
    ],
}


def aspects(all_df):
    post = all_df[(all_df["period"] == "post_covid")].copy()
    low = post["doc"].str.lower()
    regs = {a: re.compile(r"\b(?:" + "|".join(t) + r")\b") for a, t in ASPECTS.items()}
    for a, rg in regs.items():
        post[a] = low.str.contains(rg)

    post["unit"] = np.where(post["group"] == "focal", "Wizz Air", post["group"])
    rows = []
    for a in ASPECTS:
        for level, key in [("group", "unit"), ("airline", "airline")]:
            for u, g in post.groupby(key):
                m = g[a]
                rows.append({
                    "aspect": a, "level": level, "unit": u,
                    "group": g["group"].iloc[0] if level == "airline" else ("focal" if u == "Wizz Air" else u),
                    "n_reviews": len(g), "n_mentions": int(m.sum()), "share_mentions": m.mean(),
                    "mean_rating_when_mentioned": g.loc[m, "overall_rating"].mean() if m.any() else np.nan,
                    "mean_rating_when_not": g.loc[~m, "overall_rating"].mean() if (~m).any() else np.nan,
                    "share_negative_rating_when_mentioned": (g.loc[m, "overall_rating"] <= 4).mean() if m.any() else np.nan,
                    "terms": " | ".join(ASPECTS[a]),
                })
    asp = pd.DataFrame(rows)
    asp["rating_gap_mentioned_minus_not"] = asp["mean_rating_when_mentioned"] - asp["mean_rating_when_not"]
    asp.to_csv(OUT / "aspect_keywords.csv", index=False, float_format="%.4f")
    return asp


# ---------------------------------------------------------------------------
# 5. Figures
# ---------------------------------------------------------------------------
def setup_mpl():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams.update({
        "figure.facecolor": "white", "axes.facecolor": "white", "savefig.facecolor": "white",
        "font.size": 13, "axes.titlesize": 17, "axes.titleweight": "bold", "axes.labelsize": 13,
        "axes.spines.top": False, "axes.spines.right": False, "font.family": "DejaVu Sans",
    })
    return plt


def figures(df, valg, asp):
    plt = setup_mpl()
    from matplotlib.patches import Patch

    # 5a. Mean sentiment by airline (post-Covid)
    post = df[df["period"] == "post_covid"]
    s = post.groupby(["airline", "group"]).agg(sent=("tr_cont", "mean"), n=("tr_cont", "size"),
                                               rating=("overall_rating", "mean")).reset_index()
    s = s.sort_values("sent")
    fig, ax = plt.subplots(figsize=(13.33, 7.5))
    bars = ax.barh(s["airline"], s["sent"], color=[GROUP_COLORS[g] for g in s["group"]])
    for b, (_, r) in zip(bars, s.iterrows()):
        x = r["sent"]
        ax.text(x + (0.01 if x >= 0 else -0.01), b.get_y() + b.get_height() / 2,
                f"{x:+.2f}  (n={r['n']}, rating {r['rating']:.1f})", va="center",
                ha="left" if x >= 0 else "right", fontsize=11)
    ax.axvline(0, color="black", lw=0.8)
    ax.set_xlim(-1.35, 1.05)
    ax.set_xlabel("Mean text sentiment (P(positive) minus P(negative), from -1 to +1)")
    ax.set_title("Sentiment of post-Covid Economy reviews by airline (RoBERTa)")
    ax.legend(handles=[Patch(color=c, label=GROUP_LABELS[g]) for g, c in GROUP_COLORS.items()],
              loc="lower right", frameon=False)
    fig.text(0.01, 0.01, "Source: post-Covid Economy reviews (flights from July 2021), replica review site. "
             "Model cardiffnlp/twitter-roberta-base-sentiment-latest.", fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(FIG / "sentiment_by_airline.png", dpi=200)
    plt.close(fig)

    # 5b. Confusion matrix, rating (proxy) vs transformer sentiment
    from sklearn.metrics import confusion_matrix
    cm = confusion_matrix(df["ref_class"], df["tr_label"], labels=CLASSES)
    cmn = cm / cm.sum(1, keepdims=True)
    fig, ax = plt.subplots(figsize=(13.33, 7.5))
    im = ax.imshow(cmn, cmap="RdPu", vmin=0, vmax=1, aspect="auto")
    for i in range(3):
        for j in range(3):
            ax.text(j, i, f"{cmn[i, j]:.0%}\n(n={cm[i, j]})", ha="center", va="center", fontsize=15,
                    color="white" if cmn[i, j] > 0.55 else "black")
    ax.set_xticks(range(3), [CLASS_EN[c] for c in CLASSES])
    ax.set_yticks(range(3), ["Rating 1-4", "Rating 5-6", "Rating 7-10"])
    ax.set_xlabel("Text sentiment (RoBERTa)")
    ax.set_ylabel("Overall rating class (proxy)")
    ax.set_title("Overall rating versus text sentiment (share by row)")
    for sp in ax.spines.values():
        sp.set_visible(False)
    fig.colorbar(im, ax=ax, fraction=0.03, format=lambda x, _: f"{x:.0%}")
    fig.text(0.01, 0.01, f"n = {len(df):,} Economy reviews (all post-Covid and 2,000 pre-Covid drawn at random, stratified). "
             "The rating serves as a proxy, not manual coding.", fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(FIG / "confusion_rating_sentiment.png", dpi=200)
    plt.close(fig)

    # 5c. Agreement by group (macro-F1, period all) for the 3 methods
    v = valg[valg["period"] == "all"]
    meth_fr = {"transformer_roberta": "RoBERTa (transformer)", "lexicon_vader": "VADER (lexicon)",
               "tfidf_logreg_cv5": "TF-IDF + logistic (5-fold CV)"}
    fig, axes = plt.subplots(1, 2, figsize=(13.33, 7.5), sharey=False)
    width = 0.26
    groups = ["focal", "low_cost", "network"]
    for ax, metric, ttl in [(axes[0], "macro_f1", "Macro F1 (3 classes)"),
                            (axes[1], "spearman_with_rating", "Spearman correlation with the rating")]:
        for k, m in enumerate(meth_fr):
            vals = [v[(v["method"] == m) & (v["group"] == g)][metric].iloc[0] for g in groups]
            alpha = [1.0, 0.55, 0.3][k]
            xs = np.arange(3) + (k - 1) * width
            bb = ax.bar(xs, vals, width, color=[GROUP_COLORS[g] for g in groups], alpha=alpha,
                        edgecolor="black", linewidth=0.5, hatch=["", "//", ".."][k], label=meth_fr[m])
            for x, val in zip(xs, vals):
                ax.text(x, val + 0.01, f"{val:.2f}", ha="center", fontsize=10)
        ax.set_xticks(range(3), [GROUP_LABELS[g] for g in groups])
        ax.set_ylim(0, 1)
        ax.set_title(ttl, fontsize=14)
    handles = [Patch(facecolor="#bbbbbb", alpha=a, hatch=h, edgecolor="black", label=l)
               for a, h, l in zip([1.0, 0.55, 0.3], ["", "//", ".."], meth_fr.values())]
    fig.legend(handles=handles, loc="lower center", ncol=3, frameon=False, bbox_to_anchor=(0.5, 0.04))
    fig.suptitle("Agreement between text sentiment and overall rating, by group", fontsize=17, fontweight="bold")
    fig.text(0.01, 0.01, "Reference = rating class (1-4 negative, 5-6 neutral, 7-10 positive). "
             "The TF-IDF regression is trained on this reference (out-of-fold predictions).", fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.1, 1, 0.95))
    fig.savefig(FIG / "agreement_by_group.png", dpi=200)
    plt.close(fig)

    # 5d. Shares of aspect mentions (post-Covid)
    a = asp[asp["level"] == "group"].copy()
    order = (a[a["unit"] == "Wizz Air"].sort_values("share_mentions")["aspect"]).tolist()
    units = [("Wizz Air", COL_WIZZ, "Wizz Air"), ("low_cost", COL_LOW, "Low-cost"), ("network", COL_NET, "Network carriers")]
    fig, ax = plt.subplots(figsize=(13.33, 7.5))
    h = 0.27
    for k, (u, c, lab) in enumerate(units):
        vals = [a[(a["unit"] == u) & (a["aspect"] == asp_)]["share_mentions"].iloc[0] for asp_ in order]
        ys = np.arange(len(order)) + (1 - k) * h
        ax.barh(ys, vals, h, color=c, label=lab)
        for y, val in zip(ys, vals):
            ax.text(val + 0.005, y, f"{val:.0%}", va="center", fontsize=9)
    ax.set_yticks(range(len(order)), [o[0].upper() + o[1:] for o in order])
    ax.xaxis.set_major_formatter(plt.FuncFormatter(lambda x, _: f"{x:.0%}"))
    ax.set_xlabel("Share of reviews mentioning the aspect (term dictionary)")
    ax.set_title("What do post-Covid reviews talk about? Wizz Air versus the two groups")
    ax.legend(loc="lower right", frameon=False)
    nw = a[a["unit"] == "Wizz Air"]["n_reviews"].iloc[0]
    nl = a[a["unit"] == "low_cost"]["n_reviews"].iloc[0]
    nn = a[a["unit"] == "network"]["n_reviews"].iloc[0]
    fig.text(0.01, 0.01, f"Post-Covid Economy reviews: Wizz Air n={nw:,}, low-cost n={nl:,}, network n={nn:,}. "
             "A review can mention several aspects. Terms listed in aspect_keywords.csv.",
             fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(FIG / "aspects_mentions.png", dpi=200)
    plt.close(fig)


# ---------------------------------------------------------------------------
# 6. Texts: METHOD.md and READING.md
# ---------------------------------------------------------------------------
# Comments on the divergence examples, written after reading the reviews (key = review_id).
# If an identifier disappears (regenerated data), the example is simply ignored.
EXAMPLE_COMMENTS = {
    "air_france_200820": "The text says the author would give 'zero stars' and does not recommend the airline, yet the rating "
                         "entered is 10. The model is right and the rating is wrong: the scale was misread. Such cases "
                         "(high rating, negative text, not recommended) argue for cross-checking rating and text in the dashboard.",
    "easyjet_175927": "The delay comes from the airport (no wheelchair available), and the author says so explicitly: "
                      "they do not blame the airline. The text is negative because it describes the incident, while the rating judges the airline. "
                      "This is the boundary between drivers the airline controls and drivers it endures (airports).",
    "easyjet_216463": "Account of a cancellation due to illness, with negative vocabulary (illness, cancellation, conditions), then a goodwill "
                      "gesture beyond the terms and conditions. The text sounds negative, while the rating rewards the "
                      "handling of the incident: this is the service recovery effect, which cannot be seen word by word.",
    "lufthansa_216324": "The review opens with 'everything went well' and better service than on the outbound flight, then complains about "
                        "legroom and concludes the author will not fly with the airline again. The model weighs the "
                        "opening pleasantries; the rating reflects the deal-breaker (the seat).",
    "jet2_157891": "Sincere praise of the staff, then an ironic comparison ('Ryanair is the basement of air transport, "
                   "Jet2 is not far behind'). Irony and comparisons between airlines escape the model, "
                   "which was trained on short tweets.",
}


def write_method(meta, sample, val):
    n_post = int((sample["period"] == "post_covid").sum())
    n_pre = int((sample["period"] == "pre_covid").sum())
    txt = f"""# AI layer: method (generated by python/05_ai_layer.py)

## Sentiment model
- Model: `{meta['model']}` (Hugging Face), 3 classes (negative, neutral, positive), run on `{meta['device']}`.
- Text analysed: review title + body. For reviews longer than 510 tokens, we keep the first {HEAD_TOKENS} and the last {TAIL_TOKENS}
  tokens (the start sets the context, the end often contains the verdict). Reviews affected: {meta['n_truncated']:,}.
- Scope: Economy cabin; all post-Covid reviews ({n_post:,}) and a random sample of {n_pre:,} pre-Covid reviews
  (seed {SEED}) stratified by airline x rating class (proportional allocation).
- Cumulative inference time: {meta['seconds'] / 60:.1f} minutes. Cache: outputs/ai/cache/ (rerunning the script resumes where it stopped).
- Columns of sentiment_transformer.csv: `label` = most probable class, `score` = its probability,
  `p_neg`, `p_neu`, `p_pos` = probabilities. Continuous score used in the figures: p_pos minus p_neg.

## Validation: against a PROXY, not against manual coding
- The reference is the overall rating split into classes (1-4 negative, 5-6 neutral, 7-10 positive), thresholds from docs/ASSUMPTIONS.md.
  No review was coded by hand. A disagreement can therefore come from the model OR from a real gap between what
  the text says and the rating given (which is precisely the purpose of divergences.csv).
- Methods compared (same sample, n = {int(val['n'].iloc[0]):,}):
  - `transformer_roberta`: the model above, with no training on our data (zero-shot for this domain).
  - `lexicon_vader`: VADER lexicon (vaderSentiment library), compound score, thresholds +0.05 / -0.05.
  - `tfidf_logreg_cv5`: TF-IDF (unigrams and bigrams, English stop words) + weighted logistic regression,
    out-of-fold predictions in stratified 5-fold cross-validation. CAUTION: it is trained on the reference
    itself, so it is a supervised ceiling, not a like-for-like comparison.
- Metrics: accuracy, macro F1, Cohen's kappa (unweighted), Spearman correlation between the continuous score and the 1-10 rating.
- validation_by_group.csv: same metrics by group (focal = Wizz Air, low_cost, network) and period.

## Aspects (aspect_keywords.csv)
- No model: a DICTIONARY of English terms (case-insensitive regular expressions) per aspect, listed in the
  `terms` column and in the script. A review "mentions" an aspect if at least one term appears in the title or the text.
- Scope: all post-Covid Economy reviews ({n_post:,}). Levels: group (Wizz Air, low_cost, network) and airline.
- A mention does not say whether the aspect is praised or criticised; the mean rating when the aspect is mentioned and the share of ratings <= 4 give
  the direction. "Punctuality" counts only explicit mentions of on-time flights; delays are under "cancellations and delays".

## Limits
- Domain: the model was trained on tweets (short, informal); our reviews are long (median of about 110 words) and narrative.
  A review that recounts an incident and then concludes positively may be classed as negative, and vice versa.
- Truncation: for the longest reviews, the middle is not read.
- Irony and sarcasm ("great, another 5 hours delay") remain poorly captured by all three methods.
- Lower Spearman correlation for Wizz Air post-Covid: this is not a model failure but a range restriction
  (nearly 9 reviews in 10 have a rating <= 4, so there is little variance to explain); accuracy is the highest there.
- Neutral class: ratings of 5-6 are rare and fuzzy; it is the class least well recognised by all methods.
- The aspect dictionaries have imperfect recall and precision (e.g. "charged" for a phone, "gate" in a proper noun).
- Small post-Covid samples for some airlines (Jet2 22, Norwegian 23): do not over-interpret their means.
"""
    (OUT / "METHOD.md").write_text(txt, encoding="utf-8")


def fmt_pct(x, d=0):
    return f"{x * 100:.{d}f}%"


def write_reading(df, val, valg, div, asp):
    post = df[df["period"] == "post_covid"]
    tr = val.set_index("method")
    vg = valg[(valg["period"] == "post_covid")].set_index(["method", "group"])
    lines = ["# Factual reading of the AI layer (generated by python/05_ai_layer.py)", ""]
    lines.append("## Validation against the rating (proxy)")
    for m in tr.index:
        r = tr.loc[m]
        lines.append(f"- {m}: accuracy {r['accuracy']:.2f}, macro F1 {r['macro_f1']:.2f}, kappa {r['kappa']:.2f}, "
                     f"Spearman {r['spearman_with_rating']:.2f} (n = {int(r['n']):,}).")
    lines.append("- Post-Covid, transformer, by group: " + "; ".join(
        f"{GROUP_LABELS[g]} accuracy {vg.loc[('transformer_roberta', g), 'accuracy']:.2f}, "
        f"macro F1 {vg.loc[('transformer_roberta', g), 'macro_f1']:.2f}" for g in ["focal", "low_cost", "network"]) + ".")
    lines.append("")

    lines.append("## Post-Covid sentiment")
    for g in ["focal", "low_cost", "network"]:
        s = post[post["group"] == g]
        lines.append(f"- {GROUP_LABELS[g]} (n = {len(s):,}): mean sentiment {s['tr_cont'].mean():+.2f}, "
                     f"{fmt_pct((s['tr_label'] == 'negative').mean())} of texts negative, "
                     f"{fmt_pct((s['ref_class'] == 'negative').mean())} of ratings <= 4, mean rating {s['overall_rating'].mean():.2f}.")
    wz = df[df["group"] == "focal"]
    for per, per_lab in [("pre_covid", "pre-Covid"), ("post_covid", "post-Covid")]:
        s = wz[wz["period"] == per]
        lines.append(f"- Wizz Air {per_lab} (n = {len(s):,}): mean sentiment {s['tr_cont'].mean():+.2f}, "
                     f"negative texts {fmt_pct((s['tr_label'] == 'negative').mean())}.")
    lines.append("")

    lines.append("## Where text and rating diverge")
    n_lo = (div["divergence_type"] == "low_rating_positive_text").sum()
    n_hi = (div["divergence_type"] == "high_rating_negative_text").sum()
    n_low_r = (df["overall_rating"] <= 3).sum()
    n_hi_r = (df["overall_rating"] >= 8).sum()
    n_strict = int(div["strict_080"].sum())
    lines.append(f"- Rating <= 3 but clearly positive text (P(positive) >= 0.5): {n_lo} reviews out of {n_low_r:,} ratings <= 3 "
                 f"({fmt_pct(n_lo / n_low_r, 1)}).")
    lines.append(f"- Rating >= 8 but clearly negative text (P(negative) >= 0.5): {n_hi} reviews out of {n_hi_r:,} ratings >= 8 "
                 f"({fmt_pct(n_hi / n_hi_r, 1)}).")
    lines.append(f"- At the strict 0.80 threshold, only {n_strict} cases remain, all of the high rating / negative text type.")
    rec = div[div["divergence_type"] == "high_rating_negative_text"]["recommended"]
    lines.append(f"- Among ratings >= 8 with negative text, {int((rec == False).sum())} out of {len(rec)} do not recommend the airline: "
                 "a sign of a scale-entry error (10 taken as the worst rating) rather than a model error.")
    dg = div.groupby("group").size()
    ng = df.groupby("group").size()
    lines.append("- Strong divergence rate by group: " + "; ".join(
        f"{GROUP_LABELS[g]} {fmt_pct(dg.get(g, 0) / ng[g], 1)} (n = {dg.get(g, 0)} out of {ng[g]:,})" for g in ["focal", "low_cost", "network"]) + ".")
    # global disagreement (excluding neutrals): opposite direction
    opp = ((df["ref_class"] == "negative") & (df["tr_label"] == "positive")) | \
          ((df["ref_class"] == "positive") & (df["tr_label"] == "negative"))
    lines.append(f"- Directional disagreement (rating 1-4 and text classed positive, or rating 7-10 and text classed negative): {fmt_pct(opp.mean(), 1)} of reviews; "
                 + "; ".join(f"{GROUP_LABELS[g]} {fmt_pct(opp[df['group'] == g].mean(), 1)}" for g in ["focal", "low_cost", "network"]) + ".")
    neu = df[df["ref_class"] == "neutral"]
    lines.append(f"- The real weak spot is the neutral zone: out of {len(neu):,} ratings of 5-6, the text is classed negative in "
                 f"{fmt_pct((neu['tr_label'] == 'negative').mean())} of cases, neutral in {fmt_pct((neu['tr_label'] == 'neutral').mean())}, "
                 f"positive in {fmt_pct((neu['tr_label'] == 'positive').mean())}. An average review is mostly told through its incidents.")
    hi_div = div[div["divergence_type"] == "high_rating_negative_text"]
    lines.append("")

    lines.append("## Aspects (post-Covid, dictionaries)")
    a = asp[asp["level"] == "group"].pivot(index="aspect", columns="unit", values="share_mentions")
    r = asp[asp["level"] == "group"].pivot(index="aspect", columns="unit", values="mean_rating_when_mentioned")
    for asp_ in a.index:
        lines.append(f"- {asp_}: mentions Wizz Air {fmt_pct(a.loc[asp_, 'Wizz Air'])}, low-cost {fmt_pct(a.loc[asp_, 'low_cost'])}, "
                     f"network {fmt_pct(a.loc[asp_, 'network'])}; mean rating when mentioned: Wizz Air {r.loc[asp_, 'Wizz Air']:.1f}, "
                     f"low-cost {r.loc[asp_, 'low_cost']:.1f}, network {r.loc[asp_, 'network']:.1f}.")
    lines.append("")

    lines.append("## Commented examples of divergence (anonymised excerpts)")
    k = 0
    for rid, com in EXAMPLE_COMMENTS.items():
        row = div[div["review_id"] == rid]
        if row.empty:
            continue
        row = row.iloc[0]
        k += 1
        lines.append(f"{k}. {row['airline']}, {row['period']}, rating {int(row['overall_rating'])}/10, "
                     f"P(pos) {row['p_pos']:.2f}, P(neg) {row['p_neg']:.2f}.")
        lines.append(f"   Excerpt: \"{row['excerpt_start'][:220]}\"")
        lines.append(f"   Reading: {com}")
    if k == 0:
        lines.append("(No comment recorded: see divergences.csv.)")
    (OUT / "READING.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------
def main():
    t0 = time.time()
    sample = load_sample()
    log(f"Sample: {len(sample)} reviews ({(sample['period'] == 'post_covid').sum()} post-Covid, "
        f"{(sample['group'] == 'focal').sum()} Wizz Air)")
    sent, meta = run_transformer(sample)
    df = sample.merge(sent, on="review_id", how="inner")
    log("Validation")
    df, val, valg = validate(df)
    log("Divergences")
    div = divergences(df)
    log("Aspects")
    full = pd.read_csv(DATA)
    full = full[(full["cabin"] == "Economy") & full["text"].notna()].copy()
    full["doc"] = (full["title"].fillna("").str.strip() + ". " + full["text"].str.strip())
    asp = aspects(full)
    log("Figures")
    figures(df, valg, asp)
    write_method(meta, sample, val)
    write_reading(df, val, valg, div, asp)
    log(f"Finished in {time.time() - t0:.0f} s (cumulative inference {meta['seconds']:.0f} s)")
    print(val.to_string(index=False))


if __name__ == "__main__":
    main()
