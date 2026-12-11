"""
05_ai_layer.py : couche IA (cours S7 et S9, critère « innovation »).

Lancer depuis la racine du projet :
    .venv/bin/python python/05_ai_layer.py

Étapes
1. Sentiment par transformer (RoBERTa entraîné sur des tweets, cardiffnlp/twitter-roberta-base-sentiment-latest)
   sur tous les avis Economy post-Covid + un échantillon stratifié de 2 000 avis Economy pré-Covid.
   Avis longs : on garde les 255 premiers et les 255 derniers tokens (début + fin).
   Cache sur disque (outputs/ai/cache/) : le script reprend là où il s'est arrêté.
2. Validation contre un PROXY (la note globale : <= 4 négatif, 5-6 neutre, >= 7 positif), pas contre un codage
   manuel. Comparaison : transformer, lexique VADER, régression logistique TF-IDF (validation croisée 5 plis).
3. Divergences texte / note (note <= 3 mais texte très positif, note >= 8 mais texte très négatif).
4. Mentions d'aspects par dictionnaires de termes explicites (pas de modèle).
5. Figures PNG 200 dpi pour slides 16:9.

Sorties : outputs/ai/*.csv, outputs/ai/METHOD.md, outputs/ai/READING.md, outputs/ai/figures/*.png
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
MODEL_FALLBACK = "distilbert-base-uncased-finetuned-sst-2-english"  # binaire, utilisé seulement si le premier échoue
N_PRE_SAMPLE = 2000
MAX_TOKENS = 512
HEAD_TOKENS = 255
TAIL_TOKENS = 255
BATCH_SIZE = 16
CHUNK = 64  # nombre d'avis entre deux écritures du cache
# Divergence forte : la classe opposée à la note est majoritaire (probabilité >= 0,5). Avec 0,80 on n'obtient que
# 9 cas (et aucun dans le sens note basse / texte positif) : le seuil strict est gardé en colonne strict_080.
DIV_THRESHOLD = 0.50

COL_WIZZ = "#C6007E"
COL_LOW = "#2A6F97"
COL_NET = "#8A8F98"
GROUP_COLORS = {"focal": COL_WIZZ, "low_cost": COL_LOW, "network": COL_NET}
GROUP_LABELS = {"focal": "Wizz Air", "low_cost": "Low-cost", "network": "Réseau"}
CLASSES = ["negative", "neutral", "positive"]
CLASS_FR = {"negative": "Négatif", "neutral": "Neutre", "positive": "Positif"}


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def rating_class(r):
    if r <= 4:
        return "negative"
    if r <= 6:
        return "neutral"
    return "positive"


# ---------------------------------------------------------------------------
# 0. Données et échantillon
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
    # Strates : compagnie x classe de note, allocation proportionnelle
    pre["strata"] = pre["airline"] + "|" + pre["ref_class"]
    rng = np.random.default_rng(SEED)
    frac = N_PRE_SAMPLE / len(pre)
    parts = []
    for _, g in pre.groupby("strata"):
        k = int(round(len(g) * frac))
        if k > 0:
            parts.append(g.sample(n=min(k, len(g)), random_state=int(rng.integers(1e9))))
    pre_s = pd.concat(parts)
    # ajustement exact à N_PRE_SAMPLE
    if len(pre_s) > N_PRE_SAMPLE:
        pre_s = pre_s.sample(n=N_PRE_SAMPLE, random_state=SEED)
    elif len(pre_s) < N_PRE_SAMPLE:
        extra = pre.drop(pre_s.index).sample(n=N_PRE_SAMPLE - len(pre_s), random_state=SEED)
        pre_s = pd.concat([pre_s, extra])
    sample = pd.concat([post, pre_s.drop(columns="strata")])
    sample[["review_id", "period"]].to_csv(sample_path, index=False)
    return sample.copy()


# ---------------------------------------------------------------------------
# 1. Sentiment transformer avec cache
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
    except Exception as e:  # repli documenté
        log(f"Échec du chargement de {model_name} ({e}) ; repli sur {MODEL_FALLBACK}")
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
    log(f"Modèle {model_name} sur {device} ; {len(done)} avis en cache, {len(todo)} à traiter")

    meta = {"model": model_name, "device": device, "head_tokens": HEAD_TOKENS, "tail_tokens": TAIL_TOKENS}
    if meta_file.exists():
        meta.update({k: v for k, v in json.loads(meta_file.read_text()).items() if k in ("seconds", "n_truncated")})
    meta.setdefault("seconds", 0.0)
    meta.setdefault("n_truncated", 0)

    if len(todo):
        # tokenisation sans troncature, puis tête + queue pour les avis longs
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
        todo = todo.sort_values("_len")  # lots de longueurs voisines = moins de padding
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
            log(f"  {min(c0 + CHUNK, len(rows_all))}/{len(rows_all)} avis traités")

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
# 2. Validation (contre le proxy de la note)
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
    # Transformer : continu = p_pos - p_neg
    df["tr_label"] = df["label"]
    df["tr_cont"] = df["p_pos"] - df["p_neg"]

    # VADER (lexique) : seuils usuels +-0.05 sur le score composé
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

    # TF-IDF + régression logistique, prédictions hors pli (5 plis stratifiés)
    pipe = make_pipeline(
        TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, stop_words="english"),
        LogisticRegression(max_iter=2000, class_weight="balanced", random_state=SEED),
    )
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    proba = cross_val_predict(pipe, df["doc"], df["ref_class"], cv=skf, method="predict_proba")
    classes_sorted = sorted(CLASSES)  # ordre alphabétique de sklearn = negative, neutral, positive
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
# 3. Divergences texte / note
# ---------------------------------------------------------------------------
NAME_PATTERNS = [
    # retire les prénoms/noms éventuels cités après des formules usuelles (personnel nommé)
    (re.compile(r"\b(Mr|Mrs|Ms|Miss|Dr)\.?\s+[A-Z][a-z]+"), r"\1 [nom]"),
    (re.compile(r"\b(named|called)\s+[A-Z][a-z]+"), r"\1 [nom]"),
]


def anonymise(t):
    for pat, rep in NAME_PATTERNS:
        t = pat.sub(rep, t)
    return t


def excerpt(t, n=300):
    t = anonymise(re.sub(r"\s+", " ", str(t)).strip())
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + " ..."


def divergences(df):
    lo = df[(df["overall_rating"] <= 3) & (df["p_pos"] >= DIV_THRESHOLD)].assign(divergence_type="note_basse_texte_positif")
    hi = df[(df["overall_rating"] >= 8) & (df["p_neg"] >= DIV_THRESHOLD)].assign(divergence_type="note_haute_texte_negatif")
    d = pd.concat([lo, hi])
    d["strength"] = np.where(d["divergence_type"] == "note_basse_texte_positif", d["p_pos"], d["p_neg"])
    d["strict_080"] = d["strength"] >= 0.80
    d["excerpt_start"] = d["text"].apply(excerpt)
    d["excerpt_end"] = d["text"].apply(lambda t: excerpt(str(t)[-300:], 300))
    d = d.sort_values(["divergence_type", "strength"], ascending=[True, False])
    cols = ["review_id", "airline", "group", "period", "overall_rating", "recommended", "label",
            "p_neg", "p_neu", "p_pos", "vader_compound", "divergence_type", "strength", "strict_080", "title", "excerpt_start", "excerpt_end"]
    d[cols].to_csv(OUT / "divergences.csv", index=False, float_format="%.3f")
    return d


# ---------------------------------------------------------------------------
# 4. Aspects par dictionnaires
# ---------------------------------------------------------------------------
ASPECTS = {
    "annulations et retards": [
        r"cancel\w*", r"delay\w*", r"hours? late", r"late departure", r"departed late", r"reschedul\w*",
        r"divert\w*", r"missed (?:my |our |the )?connection", r"stranded",
    ],
    "remboursements et réclamations": [
        r"refund\w*", r"compensat\w*", r"claims?", r"claimed", r"vouchers?", r"eu ?261", r"chargeback",
        r"complain\w*", r"complaints?", r"reimburs\w*",
    ],
    "bagages et frais": [
        r"bags?", r"baggage", r"luggage", r"suitcases?", r"carry[- ]on", r"hand luggage", r"fees?",
        r"surcharge\w*", r"pay(?:ed)? extra", r"paid extra", r"extra charges?", r"charged", r"fined",
    ],
    "personnel et service client": [
        r"staff", r"crew", r"(?:flight )?attendants?", r"stewardess\w*", r"stewards?", r"customer servic\w*",
        r"call (?:centre|center)", r"rude", r"friendly", r"helpful", r"unhelpful", r"polite", r"impolite",
        r"agents?",
    ],
    "embarquement et aéroport": [
        r"boarding", r"boarded", r"gates?", r"queu\w*", r"check[- ]in", r"security", r"terminal",
        r"airport", r"shuttle bus", r"boarding pass\w*",
    ],
    "confort et siège": [
        r"seats?", r"seating", r"leg ?room", r"comfort\w*", r"uncomfortable", r"cramped", r"reclin\w*",
        r"knees?", r"narrow",
    ],
    "prix et rapport qualité-prix": [
        r"prices?", r"priced", r"cheap\w*", r"fares?", r"value for money", r"good value", r"expensive",
        r"affordable", r"bargain", r"overpriced", r"worth the money", r"low cost",
    ],
    "ponctualité": [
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

    # 5a. Sentiment moyen par compagnie (post-Covid)
    post = df[df["period"] == "post_covid"]
    s = post.groupby(["airline", "group"]).agg(sent=("tr_cont", "mean"), n=("tr_cont", "size"),
                                               rating=("overall_rating", "mean")).reset_index()
    s = s.sort_values("sent")
    fig, ax = plt.subplots(figsize=(13.33, 7.5))
    bars = ax.barh(s["airline"], s["sent"], color=[GROUP_COLORS[g] for g in s["group"]])
    for b, (_, r) in zip(bars, s.iterrows()):
        x = r["sent"]
        ax.text(x + (0.01 if x >= 0 else -0.01), b.get_y() + b.get_height() / 2,
                f"{x:+.2f}  (n={r['n']}, note {r['rating']:.1f})", va="center",
                ha="left" if x >= 0 else "right", fontsize=11)
    ax.axvline(0, color="black", lw=0.8)
    ax.set_xlim(-1.35, 1.05)
    ax.set_xlabel("Sentiment moyen du texte (P(positif) moins P(négatif), de -1 à +1)")
    ax.set_title("Sentiment des avis Economy post-Covid par compagnie (RoBERTa)")
    ax.legend(handles=[Patch(color=c, label=GROUP_LABELS[g]) for g, c in GROUP_COLORS.items()],
              loc="lower right", frameon=False)
    fig.text(0.01, 0.01, "Source : avis Economy post-Covid (vols à partir de juillet 2021), réplique du site d'avis. "
             "Modèle cardiffnlp/twitter-roberta-base-sentiment-latest.", fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(FIG / "sentiment_par_compagnie.png", dpi=200)
    plt.close(fig)

    # 5b. Matrice de confusion note (proxy) vs sentiment transformer
    from sklearn.metrics import confusion_matrix
    cm = confusion_matrix(df["ref_class"], df["tr_label"], labels=CLASSES)
    cmn = cm / cm.sum(1, keepdims=True)
    fig, ax = plt.subplots(figsize=(13.33, 7.5))
    im = ax.imshow(cmn, cmap="RdPu", vmin=0, vmax=1, aspect="auto")
    for i in range(3):
        for j in range(3):
            ax.text(j, i, f"{cmn[i, j]:.0%}\n(n={cm[i, j]})", ha="center", va="center", fontsize=15,
                    color="white" if cmn[i, j] > 0.55 else "black")
    ax.set_xticks(range(3), [CLASS_FR[c] for c in CLASSES])
    ax.set_yticks(range(3), ["Note 1-4", "Note 5-6", "Note 7-10"])
    ax.set_xlabel("Sentiment du texte (RoBERTa)")
    ax.set_ylabel("Classe de la note globale (proxy)")
    ax.set_title("Note globale contre sentiment du texte (part par ligne)")
    for sp in ax.spines.values():
        sp.set_visible(False)
    fig.colorbar(im, ax=ax, fraction=0.03, format=lambda x, _: f"{x:.0%}")
    fig.text(0.01, 0.01, f"n = {len(df)} avis Economy (tous les post-Covid et 2 000 pré-Covid tirés au hasard, stratifiés). "
             "La note sert de proxy, pas de codage manuel.", fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(FIG / "confusion_note_sentiment.png", dpi=200)
    plt.close(fig)

    # 5c. Accord par groupe (macro-F1, période all) pour les 3 méthodes
    v = valg[valg["period"] == "all"]
    meth_fr = {"transformer_roberta": "RoBERTa (transformer)", "lexicon_vader": "VADER (lexique)",
               "tfidf_logreg_cv5": "TF-IDF + logistique (CV 5 plis)"}
    fig, axes = plt.subplots(1, 2, figsize=(13.33, 7.5), sharey=False)
    width = 0.26
    groups = ["focal", "low_cost", "network"]
    for ax, metric, ttl in [(axes[0], "macro_f1", "F1 macro (3 classes)"),
                            (axes[1], "spearman_with_rating", "Corrélation de Spearman avec la note")]:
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
    fig.suptitle("Accord entre sentiment du texte et note globale, par groupe", fontsize=17, fontweight="bold")
    fig.text(0.01, 0.01, "Référence = classe de la note (1-4 négatif, 5-6 neutre, 7-10 positif). "
             "La régression TF-IDF est entraînée sur cette référence (prédictions hors pli).", fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.1, 1, 0.95))
    fig.savefig(FIG / "accord_par_groupe.png", dpi=200)
    plt.close(fig)

    # 5d. Parts de mentions d'aspects (post-Covid)
    a = asp[asp["level"] == "group"].copy()
    order = (a[a["unit"] == "Wizz Air"].sort_values("share_mentions")["aspect"]).tolist()
    units = [("Wizz Air", COL_WIZZ, "Wizz Air"), ("low_cost", COL_LOW, "Low-cost"), ("network", COL_NET, "Réseau")]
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
    ax.set_xlabel("Part des avis qui mentionnent l'aspect (dictionnaire de termes)")
    ax.set_title("De quoi parlent les avis post-Covid ? Wizz Air face aux deux groupes")
    ax.legend(loc="lower right", frameon=False)
    nw = a[a["unit"] == "Wizz Air"]["n_reviews"].iloc[0]
    nl = a[a["unit"] == "low_cost"]["n_reviews"].iloc[0]
    nn = a[a["unit"] == "network"]["n_reviews"].iloc[0]
    fig.text(0.01, 0.01, f"Avis Economy post-Covid : Wizz Air n={nw}, low-cost n={nl}, réseau n={nn}. "
             "Un avis peut mentionner plusieurs aspects. Termes listés dans aspect_keywords.csv.",
             fontsize=9, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(FIG / "aspects_mentions.png", dpi=200)
    plt.close(fig)


# ---------------------------------------------------------------------------
# 6. Textes : METHOD.md et READING.md
# ---------------------------------------------------------------------------
# Commentaires des exemples de divergence, rédigés après lecture des avis (clé = review_id).
# Si un identifiant disparaît (données régénérées), l'exemple est simplement ignoré.
EXAMPLE_COMMENTS = {
    "air_france_200820": "Le texte dit vouloir mettre « zéro étoile » et l'auteur ne recommande pas la compagnie, mais la note "
                         "saisie est 10. Le modèle a raison et la note est fausse : erreur de sens de l'échelle. Ces cas "
                         "(note haute, texte négatif, non recommandé) plaident pour croiser note et texte dans le dashboard.",
    "easyjet_175927": "Le retard vient de l'aéroport (pas de fauteuil roulant disponible), et l'auteur le dit explicitement : "
                      "il ne blâme pas la compagnie. Le texte est négatif car il décrit l'incident, la note juge la compagnie. "
                      "C'est la frontière entre moteurs contrôlés par la compagnie et moteurs subis (aéroports).",
    "easyjet_216463": "Récit d'une annulation pour maladie, vocabulaire négatif (maladie, annulation, conditions), puis un geste "
                      "commercial au-delà des conditions générales. Le texte « sonne » négatif, la note récompense la "
                      "gestion de l'incident : c'est l'effet de la récupération de service, qui ne se voit pas mot à mot.",
    "lufthansa_216324": "L'avis s'ouvre sur « tout s'est bien passé » et un service meilleur qu'à l'aller, puis reproche "
                        "l'espace aux jambes et conclut qu'il ne volera plus avec la compagnie. Le modèle pèse les "
                        "politesses du début ; la note retient le point bloquant (le siège).",
    "jet2_157891": "Éloge sincère du personnel, puis comparaison ironique (« Ryanair est le sous-sol du transport aérien, "
                   "Jet2 n'est pas loin derrière »). Ironie et comparaisons entre compagnies échappent au modèle, "
                   "entraîné sur des tweets courts.",
}


def write_method(meta, sample, val):
    n_post = int((sample["period"] == "post_covid").sum())
    n_pre = int((sample["period"] == "pre_covid").sum())
    txt = f"""# Couche IA : méthode (généré par python/05_ai_layer.py)

## Modèle de sentiment
- Modèle : `{meta['model']}` (Hugging Face), 3 classes (négatif, neutre, positif), exécuté sur `{meta['device']}`.
- Texte analysé : titre + corps de l'avis. Avis de plus de 510 tokens : on garde les {HEAD_TOKENS} premiers et les {TAIL_TOKENS} derniers
  tokens (le début pose le contexte, la fin contient souvent le verdict). Avis concernés : {meta['n_truncated']}.
- Périmètre : cabine Economy ; tous les avis post-Covid ({n_post}) et un échantillon de {n_pre} avis pré-Covid
  tiré au hasard (seed {SEED}) avec stratification compagnie x classe de note (allocation proportionnelle).
- Durée cumulée d'inférence : {meta['seconds'] / 60:.1f} minutes. Cache : outputs/ai/cache/ (relancer le script reprend où il s'est arrêté).
- Colonnes de sentiment_transformer.csv : `label` = classe la plus probable, `score` = sa probabilité,
  `p_neg`, `p_neu`, `p_pos` = probabilités. Score continu utilisé dans les figures : p_pos moins p_neg.

## Validation : contre un PROXY, pas contre un codage manuel
- La référence est la note globale découpée en classes (1-4 négatif, 5-6 neutre, 7-10 positif), seuils de docs/ASSUMPTIONS.md.
  Aucun avis n'a été codé à la main. Un désaccord peut donc venir du modèle OU de l'écart réel entre ce que dit
  le texte et la note donnée (c'est justement l'objet de divergences.csv).
- Méthodes comparées (même échantillon, n = {int(val['n'].iloc[0])}) :
  - `transformer_roberta` : le modèle ci-dessus, sans aucun entraînement sur nos données (zéro-shot pour ce domaine).
  - `lexicon_vader` : lexique VADER (bibliothèque vaderSentiment), score composé, seuils +0.05 / -0.05.
  - `tfidf_logreg_cv5` : TF-IDF (unigrammes et bigrammes, mots vides anglais) + régression logistique pondérée,
    prédictions hors pli en validation croisée stratifiée 5 plis. ATTENTION : elle est entraînée sur la référence
    elle-même, c'est donc un plafond supervisé, pas une comparaison à armes égales.
- Indicateurs : accuracy, F1 macro, kappa de Cohen (non pondéré), corrélation de Spearman entre le score continu et la note 1-10.
- validation_by_group.csv : mêmes indicateurs par groupe (focal = Wizz Air, low_cost, network) et période.

## Aspects (aspect_keywords.csv)
- Pas de modèle : un DICTIONNAIRE de termes anglais (expressions régulières, insensibles à la casse) par aspect, listé dans la
  colonne `terms` et dans le script. Un avis « mentionne » un aspect si au moins un terme apparaît dans le titre ou le texte.
- Périmètre : tous les avis Economy post-Covid ({n_post}). Niveaux : groupe (Wizz Air, low_cost, network) et compagnie.
- Une mention ne dit pas si l'aspect est loué ou critiqué ; la note moyenne quand l'aspect est mentionné et la part de notes <= 4 donnent
  le sens. « Ponctualité » ne compte que les mentions explicites de vols à l'heure ; les retards sont dans « annulations et retards ».

## Limites
- Domaine : le modèle a été entraîné sur des tweets (courts, informels) ; nos avis sont longs (médiane d'environ 110 mots) et narratifs.
  Un avis qui raconte un incident puis conclut positivement peut être classé négatif, et inversement.
- Troncature : pour les avis les plus longs, le milieu n'est pas lu.
- Ironie et sarcasme (« great, another 5 hours delay ») restent mal captés par les trois méthodes.
- Corrélation de Spearman plus faible chez Wizz Air post-Covid : ce n'est pas un échec du modèle mais une restriction
  de l'étendue (près de 9 avis sur 10 ont une note <= 4, donc peu de variance à expliquer) ; l'accuracy y est la plus haute.
- Classe neutre : la note 5-6 est rare et floue ; c'est la classe la moins bien reconnue par toutes les méthodes.
- Les dictionnaires d'aspects ont un rappel et une précision imparfaits (ex. « charged » pour un téléphone, « gate » dans un nom propre).
- Effectifs post-Covid faibles pour certaines compagnies (Jet2 22, Norwegian 23) : ne pas surinterpréter leurs moyennes.
"""
    (OUT / "METHOD.md").write_text(txt, encoding="utf-8")


def fmt_pct(x, d=0):
    return f"{x * 100:.{d}f} %"


def write_reading(df, val, valg, div, asp):
    post = df[df["period"] == "post_covid"]
    tr = val.set_index("method")
    vg = valg[(valg["period"] == "post_covid")].set_index(["method", "group"])
    lines = ["# Lecture factuelle de la couche IA (généré par python/05_ai_layer.py)", ""]
    lines.append("## Validation contre la note (proxy)")
    for m in tr.index:
        r = tr.loc[m]
        lines.append(f"- {m} : accuracy {r['accuracy']:.2f}, F1 macro {r['macro_f1']:.2f}, kappa {r['kappa']:.2f}, "
                     f"Spearman {r['spearman_with_rating']:.2f} (n = {int(r['n'])}).")
    lines.append("- Post-Covid, transformer, par groupe : " + " ; ".join(
        f"{GROUP_LABELS[g]} accuracy {vg.loc[('transformer_roberta', g), 'accuracy']:.2f}, "
        f"F1 macro {vg.loc[('transformer_roberta', g), 'macro_f1']:.2f}" for g in ["focal", "low_cost", "network"]) + ".")
    lines.append("")

    lines.append("## Sentiment post-Covid")
    for g in ["focal", "low_cost", "network"]:
        s = post[post["group"] == g]
        lines.append(f"- {GROUP_LABELS[g]} (n = {len(s)}) : sentiment moyen {s['tr_cont'].mean():+.2f}, "
                     f"{fmt_pct((s['tr_label'] == 'negative').mean())} de textes négatifs, "
                     f"{fmt_pct((s['ref_class'] == 'negative').mean())} de notes <= 4, note moyenne {s['overall_rating'].mean():.2f}.")
    wz = df[df["group"] == "focal"]
    for per in ["pre_covid", "post_covid"]:
        s = wz[wz["period"] == per]
        lines.append(f"- Wizz Air {per} (n = {len(s)}) : sentiment moyen {s['tr_cont'].mean():+.2f}, "
                     f"textes négatifs {fmt_pct((s['tr_label'] == 'negative').mean())}.")
    lines.append("")

    lines.append("## Où le texte et la note divergent")
    n_lo = (div["divergence_type"] == "note_basse_texte_positif").sum()
    n_hi = (div["divergence_type"] == "note_haute_texte_negatif").sum()
    n_low_r = (df["overall_rating"] <= 3).sum()
    n_hi_r = (df["overall_rating"] >= 8).sum()
    n_strict = int(div["strict_080"].sum())
    lines.append(f"- Note <= 3 mais texte nettement positif (P(positif) >= 0,5) : {n_lo} avis sur {n_low_r} notes <= 3 "
                 f"({fmt_pct(n_lo / n_low_r, 1)}).")
    lines.append(f"- Note >= 8 mais texte nettement négatif (P(négatif) >= 0,5) : {n_hi} avis sur {n_hi_r} notes >= 8 "
                 f"({fmt_pct(n_hi / n_hi_r, 1)}).")
    lines.append(f"- Au seuil strict de 0,80, il ne reste que {n_strict} cas, tous du type note haute / texte négatif.")
    rec = div[div["divergence_type"] == "note_haute_texte_negatif"]["recommended"]
    lines.append(f"- Parmi les notes >= 8 au texte négatif, {int((rec == False).sum())} sur {len(rec)} ne recommandent pas la compagnie : "
                 "indice d'erreur de saisie de l'échelle (10 pris pour la pire note) plutôt que d'erreur du modèle.")
    dg = div.groupby("group").size()
    ng = df.groupby("group").size()
    lines.append("- Taux de divergence forte par groupe : " + " ; ".join(
        f"{GROUP_LABELS[g]} {fmt_pct(dg.get(g, 0) / ng[g], 1)} (n = {dg.get(g, 0)} sur {ng[g]})" for g in ["focal", "low_cost", "network"]) + ".")
    # désaccord global (hors neutres) : sens opposé
    opp = ((df["ref_class"] == "negative") & (df["tr_label"] == "positive")) | \
          ((df["ref_class"] == "positive") & (df["tr_label"] == "negative"))
    lines.append(f"- Désaccord de sens (note 1-4 et texte classé positif, ou note 7-10 et texte classé négatif) : {fmt_pct(opp.mean(), 1)} des avis ; "
                 + " ; ".join(f"{GROUP_LABELS[g]} {fmt_pct(opp[df['group'] == g].mean(), 1)}" for g in ["focal", "low_cost", "network"]) + ".")
    neu = df[df["ref_class"] == "neutral"]
    lines.append(f"- Le vrai point faible est la zone neutre : sur {len(neu)} notes 5-6, le texte est classé négatif dans "
                 f"{fmt_pct((neu['tr_label'] == 'negative').mean())} des cas, neutre dans {fmt_pct((neu['tr_label'] == 'neutral').mean())}, "
                 f"positif dans {fmt_pct((neu['tr_label'] == 'positive').mean())}. Un avis moyen se raconte surtout par ses incidents.")
    hi_div = div[div["divergence_type"] == "note_haute_texte_negatif"]
    lines.append("")

    lines.append("## Aspects (post-Covid, dictionnaires)")
    a = asp[asp["level"] == "group"].pivot(index="aspect", columns="unit", values="share_mentions")
    r = asp[asp["level"] == "group"].pivot(index="aspect", columns="unit", values="mean_rating_when_mentioned")
    for asp_ in a.index:
        lines.append(f"- {asp_} : mentions Wizz Air {fmt_pct(a.loc[asp_, 'Wizz Air'])}, low-cost {fmt_pct(a.loc[asp_, 'low_cost'])}, "
                     f"réseau {fmt_pct(a.loc[asp_, 'network'])} ; note moyenne quand mentionné : Wizz Air {r.loc[asp_, 'Wizz Air']:.1f}, "
                     f"low-cost {r.loc[asp_, 'low_cost']:.1f}, réseau {r.loc[asp_, 'network']:.1f}.")
    lines.append("")

    lines.append("## Exemples commentés de divergence (extraits anonymisés)")
    k = 0
    for rid, com in EXAMPLE_COMMENTS.items():
        row = div[div["review_id"] == rid]
        if row.empty:
            continue
        row = row.iloc[0]
        k += 1
        lines.append(f"{k}. {row['airline']}, {row['period']}, note {int(row['overall_rating'])}/10, "
                     f"P(pos) {row['p_pos']:.2f}, P(nég) {row['p_neg']:.2f}.")
        lines.append(f"   Extrait : « {row['excerpt_start'][:220]} »")
        lines.append(f"   Lecture : {com}")
    if k == 0:
        lines.append("(Aucun commentaire enregistré : voir divergences.csv.)")
    (OUT / "READING.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------
def main():
    t0 = time.time()
    sample = load_sample()
    log(f"Échantillon : {len(sample)} avis ({(sample['period'] == 'post_covid').sum()} post-Covid, "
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
    log(f"Terminé en {time.time() - t0:.0f} s (inférence cumulée {meta['seconds']:.0f} s)")
    print(val.to_string(index=False))


if __name__ == "__main__":
    main()
