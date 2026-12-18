"""Builds the final deck (PPTX, 16:9) from the files in outputs/. All figures are read from the CSVs.
Usage (project root): .venv/bin/python python/06_build_deck.py
Output: outputs/deck/Wizz_Air_Marketing_Analytics.pptx (+ own figures in outputs/deck/figures/).
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__)))
import pandas as pd, numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from deck_lib import *

P = lambda *a: os.path.join(*a)
OUT = "outputs/deck"; FIG = P(OUT, "figures"); os.makedirs(FIG, exist_ok=True)
C_W, C_L, C_N, INKH = "#C6007E", "#2A6F97", "#8A8F98", "#1F242D"

def fr(x, d=1):
    return f"{x:.{d}f}"
def pc(x, d=0):
    return f"{100*x:.{d}f}" + "%"
def nb(x):
    return f"{int(x):,}"

# ------------------------------------------------------------------ data
rev = pd.read_csv("data/clean/reviews.csv", low_memory=False)
eco = rev[rev.cabin == "Economy"].copy()
post = eco[eco.period == "post_covid"]
w = post[post.airline == "Wizz Air"]
lc = post[post.group == "low_cost"]; nw = post[post.group == "network"]
sat = pd.read_csv("outputs/positioning/satisfaction_shares.csv")
sat_g = pd.read_csv("outputs/positioning/satisfaction_shares_groups.csv")
evo = pd.read_csv("outputs/recommendation/evolution_pre_post.csv")
subs = pd.read_csv("outputs/recommendation/subratings_wizz_vs_groups_post.csv")
recd = pd.read_csv("outputs/recommendation/recommended_share_post.csv").set_index("grp")
quarter = pd.read_csv("outputs/recommendation/wizz_quarterly.csv")
airports = pd.read_csv("outputs/recommendation/wizz_airports_post.csv")
ttypes = pd.read_csv("outputs/recommendation/wizz_traveller_types_post.csv")
ip = pd.read_csv("outputs/topics/importance_performance.csv")
drv = pd.read_csv("outputs/topics/topic_drivers.csv")
cov = pd.read_csv("outputs/topics/topic_coverage.csv")
r2 = pd.read_csv("outputs/topics/r2_text_vs_subratings.csv").set_index("model")["r2"]
rob = pd.read_csv("outputs/topics/robustness_lda_halfsample.csv")
sk = pd.read_csv("outputs/topics/searchK_results.csv")
val = pd.read_csv("outputs/ai/validation.csv").set_index("method")
valg = pd.read_csv("outputs/ai/validation_by_group.csv")
asp = pd.read_csv("outputs/ai/aspect_keywords.csv")
sent = pd.read_csv("outputs/ai/sentiment_transformer.csv").merge(rev[["review_id", "airline", "group", "period", "overall_rating"]], on="review_id")
div = pd.read_csv("outputs/ai/divergences.csv")
counts = pd.read_csv("outputs/positioning/counts_usable.csv")

wz = sat[(sat.airline == "Wizz Air") & (sat.period == "post_covid")].iloc[0]
g_lc = sat_g[(sat_g.group == "low_cost") & (sat_g.period == "post_covid")].iloc[0]
g_nw = sat_g[(sat_g.group == "network") & (sat_g.period == "post_covid")].iloc[0]
wz_pre = sat[(sat.airline == "Wizz Air") & (sat.period == "pre_covid")].iloc[0]

def aspect(aspname, unit):
    r = asp[(asp.aspect == aspname) & (asp.unit == unit)]
    return r.iloc[0] if len(r) else None
asp_names = sorted(asp.aspect.unique())
a_cancel = aspect("cancellations and delays", "Wizz Air")
a_refund = aspect("refunds and complaints", "Wizz Air")
t10 = ip[ip.topic == 10].iloc[0]; t7 = ip[ip.topic == 7].iloc[0]; t9 = ip[ip.topic == 9].iloc[0]; t8 = ip[ip.topic == 8].iloc[0]
top_unfav = ip.sort_values("gap", ascending=False).head(3)

# ------------------------------------------------------------------ figures maison
plt.rcParams.update({"font.family": ["Arial", "DejaVu Sans"], "axes.spines.top": False, "axes.spines.right": False})
def colour(g, a):
    return C_W if a == "Wizz Air" else (C_L if g == "low_cost" else C_N)

# F1: pre/post change by airline
e = evo.sort_values("mean_rating_post_covid")
fig, ax = plt.subplots(figsize=(10, 5.4), dpi=200)
for i, (_, r) in enumerate(e.iterrows()):
    c = colour(r.group, r.airline)
    ax.plot([r.mean_rating_pre_covid, r.mean_rating_post_covid], [i, i], color=c, lw=2, alpha=.5)
    ax.scatter(r.mean_rating_pre_covid, i, s=60, facecolors="white", edgecolors=c, lw=2, zorder=3)
    ax.scatter(r.mean_rating_post_covid, i, s=70, color=c, zorder=4)
ax.set_yticks(range(len(e))); ax.set_yticklabels([f"{a} (n={int(n)})" for a, n in zip(e.airline, e.n_post_covid)], fontsize=10)
for lab, a in zip(ax.get_yticklabels(), e.airline):
    if a == "Wizz Air": lab.set_color(C_W); lab.set_fontweight("bold")
ax.set_xlabel("Mean rating out of 10 (open circle: before mid-2021, filled dot: after)", fontsize=10)
ax.grid(axis="x", alpha=.25); ax.set_xlim(1, 7)
plt.tight_layout(); plt.savefig(P(FIG, "pre_post_change.png")); plt.close()

# F2 : sous-notes Wizz vs groupes
core = ["sub_seat_comfort", "sub_cabin_staff_service", "sub_ground_service", "sub_value_for_money"]
lab4 = ["Seat comfort", "Cabin staff", "Ground service", "Value for money"]
sg = subs.set_index("grp")
fig, ax = plt.subplots(figsize=(10, 5.4), dpi=200)
x = np.arange(4); wdt = .26
for k, (g, col, nm) in enumerate([("Wizz Air", C_W, "Wizz Air"), ("low_cost", C_L, "Competing low-cost"), ("network", C_N, "Network carriers")]):
    vals = [sg.loc[g, c] for c in core]
    b = ax.bar(x + (k - 1) * wdt, vals, wdt, color=col, label=nm)
    for xi, v in zip(x + (k - 1) * wdt, vals): ax.text(xi, v + .04, fr(v, 1), ha="center", fontsize=9)
ax.set_xticks(x); ax.set_xticklabels(lab4, fontsize=11); ax.set_ylabel("Mean sub-rating (out of 5)")
ax.set_ylim(0, 3.6); ax.legend(frameon=False, loc="upper right", fontsize=10)
plt.tight_layout(); plt.savefig(P(FIG, "subratings_wizz_vs_groups.png")); plt.close()

# F3: topic share gaps, Wizz Air vs competitors (post-Covid)
d = ip.sort_values("gap")
fig, ax = plt.subplots(figsize=(10, 5.6), dpi=200)
ax.barh(range(len(d)), d.gap * 100, color=[C_W if g > 0 else C_N for g in d.gap])
ax.set_yticks(range(len(d))); ax.set_yticklabels(d.label, fontsize=10)
for i, g in enumerate(d.gap): ax.text(g * 100 + (.25 if g > 0 else -.25), i, f"{g*100:+.1f}", va="center", ha="left" if g > 0 else "right", fontsize=9)
ax.axvline(0, color=INKH, lw=.8); ax.set_xlabel("Gap in share of review content, Wizz Air minus competitors (points)", fontsize=10)
ax.set_xlim(-7, 12); ax.grid(axis="x", alpha=.2)
plt.tight_layout(); plt.savefig(P(FIG, "topic_gaps_wizz.png")); plt.close()

# F4 : note trimestrielle Wizz Air
q = quarter.copy()
fig, ax = plt.subplots(figsize=(10, 4.8), dpi=200)
ax.plot(range(len(q)), q.mean_rating, color=C_W, lw=2.2, marker="o")
for i, (m, n) in enumerate(zip(q.mean_rating, q.n)):
    ax.text(i, m + .18, f"n={int(n)}", ha="center", fontsize=7.5, color=C_N)
ax.set_xticks(range(len(q))); ax.set_xticklabels(q.quarter, rotation=60, fontsize=8)
ax.set_ylim(0, 4.5); ax.set_ylabel("Mean rating (out of 10)"); ax.grid(axis="y", alpha=.25)
plt.tight_layout(); plt.savefig(P(FIG, "wizz_quarterly_rating.png")); plt.close()


# F5: importance-performance matrix (redrawn: full legend)
m = ip.merge(drv[["topic", "coef"]], on="topic")
fig, (ax, axl) = plt.subplots(1, 2, figsize=(11, 5.6), dpi=200, gridspec_kw={"width_ratios": [1.5, 1]})
for _, r in m.iterrows():
    unfav = (r.gap > 0 and r.coef < 0) or (r.gap < 0 and r.coef > 0)
    ax.scatter(r.importance, r.gap * 100, s=60 + 2600 * r.wizz_share, color=C_W if unfav else C_L, alpha=.78, edgecolors="white", lw=1)
    ax.text(r.importance + .035, r.gap * 100 + .35, f"T{int(r.topic)}", fontsize=10, fontweight="bold")
ax.axhline(0, color=INKH, lw=.8)
ax.set_xlabel("Topic importance for the rating (0 to 1)", fontsize=10)
ax.set_ylabel("Share gap: Wizz Air minus competitors (points)", fontsize=10)
ax.set_xlim(0, 1.15); ax.grid(alpha=.2)
axl.axis("off")
axl.text(0, 1.0, "Topics", fontsize=11, fontweight="bold", va="top")
for i, r in m.sort_values("topic").iterrows():
    axl.text(0, .93 - .075 * (int(r.topic) - 1), f"T{int(r.topic)}  {r.label}", fontsize=9, va="top")
axl.scatter([.02], [-.02], s=70, color=C_W); axl.text(.07, -.02, "Unfavourable to Wizz Air", fontsize=9, va="center")
axl.scatter([.02], [-.10], s=70, color=C_L); axl.text(.07, -.10, "Favourable or neutral", fontsize=9, va="center")
axl.text(0, -.18, "Bubble size: topic share at Wizz Air", fontsize=8.5, color="#5B6370")
axl.set_xlim(0, 1); axl.set_ylim(-.25, 1.02)
plt.tight_layout(); plt.savefig(P(FIG, "importance_performance.png")); plt.close()

# ------------------------------------------------------------------ deck
prs = new_deck()
SRC = "Economy reviews, course replica site (crawled March 2023). Post-Covid: flights from July 2021 onwards."
PF, TF, AF = "outputs/positioning/figures/", "outputs/topics/figures/", "outputs/ai/figures/"

# waffle on the title slide: 100 Wizz Air post-Covid reviews by category
n_dis = round(100 * wz.share_dissatisfied); n_sat = round(100 * wz.share_satisfied); n_neu = 100 - n_dis - n_sat
rank_sat = int((sat[sat.period == "post_covid"].share_satisfied > wz.share_satisfied).sum()) + 1
n_air = sat[sat.period == "post_covid"].airline.nunique()

# 1 title
title_slide(prs, "MARKETING ANALYTICS  ·  MSC DSBA  ·  ESSEC x CENTRALESUPÉLEC",
            ["Wizz Air:", "rebuilding the", "[[brand after Covid]]"],
            "Analysis of " + nb(len(eco)) + " passenger reviews: positioning, satisfaction drivers and a monitoring dashboard",
            ["Bryan Boislève  ·  Mizaan-Abbas Katchera  ·  Alfred Lévèque de Vilmorin", "Paul-Elie Péraudeau  ·  Julien Rous"],
            "GROUP PROJECT  ·  DECEMBER 2026  ·  SECTIONS: TO BE ADDED")

# 2 headline numbers
lc_cancel = aspect("cancellations and delays", "low_cost").share_mentions
def cmp(wv, lv, wt, lt):
    return ("compare", [("Wizz Air", wt, wv, ACCENT), ("Low-cost", lt, lv, BLUE)])
stat_slide(prs, "Wizz Air sits at the [[bottom of the market]]",
           [{"icon": "star", "num": fr(wz.mean_rating, 1) + " / 10", "size": 32, "label": f"mean post-Covid rating (Economy, n = {int(wz.n)})",
             "viz": cmp(wz.mean_rating / 10, g_lc.mean_rating / 10, fr(wz.mean_rating, 1), fr(g_lc.mean_rating, 1))},
            {"icon": "down", "num": pc(wz.share_dissatisfied), "size": 32, "label": "of reviews are dissatisfied (rating of 4 or less)",
             "viz": cmp(wz.share_dissatisfied, g_lc.share_dissatisfied, pc(wz.share_dissatisfied), pc(g_lc.share_dissatisfied))},
            {"icon": "no", "num": pc(a_cancel.share_mentions), "size": 32, "label": "of reviews mention cancellations or delays; their mean rating is " + fr(a_cancel.mean_rating_when_mentioned, 1),
             "viz": cmp(a_cancel.share_mentions, lc_cancel, pc(a_cancel.share_mentions), pc(lc_cancel))},
            {"icon": "chat", "num": pc(recd.loc['Wizz Air', 'share_recommended']), "size": 32, "label": "of passengers recommend the airline",
             "viz": cmp(recd.loc['Wizz Air', 'share_recommended'], recd.loc['low_cost', 'share_recommended'], pc(recd.loc['Wizz Air', 'share_recommended']), pc(recd.loc['low_cost', 'share_recommended']))}],
           sub="After Covid, reviews point to specific and mostly internal causes", tag="Executive summary", source=SRC,
           left={"counts": [n_dis, n_neu, n_sat], "colors": [ACCENT, GREY, INK], "caption": "100 Wizz Air reviews since mid-2021, by rating",
                 "legend": [(f"{n_dis} dissatisfied (rating 4 or less)", ACCENT), (f"{n_neu} neutral (5 or 6)", GREY), (f"{n_sat} satisfied (7 or more)", INK)]},
           notes="Message: Wizz Air is poorly perceived, but the whole market has dropped. Reviews give precise operational causes: cancellations, refunds, customer service, delays, baggage fees. Each card compares Wizz Air with the competing low-cost airlines.")

# 3 summary text
bullets_slide(prs, "What we [[recommend]] to the CEO and the CMO", [
    f"Market map: Wizz Air is among the least well perceived airlines ({rank_sat}th of {n_air} on share of satisfied passengers), close to Vueling",
    "Satisfaction drivers: crew and assistance raise the rating; cancellations, refunds, customer service, delays and fees lower it",
    "Main gap with competitors: Wizz Air reviews devote " + f"{(t10.wizz_share-t10.competitor_share)*100:.0f}" + " more points of content to cancellations, refunds and customer service",
    "Recommended positioning: a low-cost airline that keeps its word (low prices, clear rules, quick help when a flight changes), advertised only after these issues are fixed",
    "Dashboard: monthly tracking of 3 figures (rating, share of dissatisfied, gap with low-cost airlines), refreshable with new reviews"],
    tag="Executive summary", source=SRC,
    notes="The recommendations are associations observed in self-selected reviews, not proven causes.")

# 4 context and mission
bullets_slide(prs, "The [[mission]]: a strong brand again in a changed market", [
    "The crisis: Wizz Air kept ordering aircraft and opening bases; its costs and fares put it in a good position",
    "The damage: the 2022 restart brought staff shortages, congested airports, delays, cancellations and criticised refunds",
    "The perception: passengers often see Wizz Air as \"the cheapest\", sometimes as an airline to avoid; Ryanair and easyJet target the same travellers",
    "The request: the CEO and the CMO expect a market map, the satisfaction drivers of competitors and a monitoring dashboard"],
    tag="Project outline", source="Official case brief (teaching case: Wizz Air is not involved)", icons=["bolt", "down", "chat", "right"])

# 5 plan
table_slide(prs, "Our plan in [[five steps]]",
            ["Step", "Question", "Method"],
            [["1. Data", "Which reviews, what quality?", "Crawl of the replica site, cleaning, Economy scope"],
             ["2. Positioning", "Where does Wizz Air stand?", "Satisfaction by airline, relative PCA, sub-rating heatmap"],
             ["3. Drivers", "What raises or lowers the rating?", "STM topic model, rating ~ topics regression, importance-performance"],
             ["4. AI", "Does the text confirm the rating?", "RoBERTa sentiment, aspect dictionaries, validation"],
             ["5. Decision", "Which positioning, which monitoring?", "Shiny dashboard, positioning statement"]],
            sub="From crawl to recommendation", tag="Project outline", col_widths=[2.2, 4.4, 5.5], size=15, source="Team plan")

# 6 data numbers
stat_slide(prs, "13 airlines, [[" + nb(len(eco)) + " usable]] Economy reviews",
           [{"icon": "right", "num": "13", "size": 30, "label": "airlines: Wizz Air, 6 competing low-cost airlines, 6 network carriers",
             "viz": ("squares", [(1, ACCENT), (6, BLUE), (6, GREY)], "1 Wizz Air, 6 low-cost, 6 network")},
            {"icon": "chat", "num": nb(len(rev)), "size": 30, "label": "clean reviews after cleaning; " + nb(len(eco)) + " in Economy class",
             "viz": ("bar", len(eco) / len(rev), f"Economy: {pc(len(eco) / len(rev))} of clean reviews")},
            {"icon": "star", "num": nb(int(wz.n)), "size": 30, "label": "Wizz Air post-Covid reviews (" + nb((eco.airline == "Wizz Air").sum()) + " in total)",
             "viz": ("bar", wz.n / (eco.airline == "Wizz Air").sum(), f"Post-Covid: {pc(wz.n / (eco.airline == 'Wizz Air').sum())} of Wizz Air reviews")},
            {"icon": "time", "num": "2009-2023", "size": 30, "label": "period covered; " + nb(len(post)) + " Economy reviews since July 2021",
             "viz": ("timeline", 2009, 2023, 2021.5, "Post-Covid window in magenta")}],
           sub="Crawled from the course replica site", tag="Data", source="Crawl of the replica site; scripts R/01_crawl.R and R/02_clean.R",
           notes="Eurowings is absent from the replica site: replaced by Volotea (low-cost), as the brief allows. Volotea has 97 post-Covid reviews.")

# 7 volumes table
vol = (eco.groupby(["airline", "group", "period"]).size().unstack(fill_value=0).reset_index())
vol["note_post"] = vol.airline.map(sat[sat.period == "post_covid"].set_index("airline").mean_rating)
vol["g_order"] = vol.group.map({"focal": 0, "low_cost": 1, "network": 2})
vol = vol.sort_values(["g_order", "post_covid"], ascending=[True, False])
glab = {"focal": "Wizz Air", "low_cost": "Low-cost", "network": "Network"}
rows = [[a, glab[g], nb(pre), nb(po), fr(nt, 1)] for a, g, pre, po, nt in zip(vol.airline, vol.group, vol.pre_covid, vol.post_covid, vol.note_post)]
table_slide(prs, "Post-Covid samples are fine for Wizz Air, [[thin for Jet2 and Norwegian]]",
            ["Airline", "Group", "Reviews before mid-2021", "Reviews since mid-2021", "Post-Covid rating"], rows,
            tag="Data", col_widths=[3.2, 1.8, 2.6, 2.6, 2.0], size=13, source=SRC + " Jet2 (22) and Norwegian (23): interpret with caution.")

# 8 distribution
image_slide(prs, f"Ratings are polarised: [[{pc((post.overall_rating <= 2).mean())} of reviews give 1 or 2]] out of 10", PF + "01_rating_distribution_postcovid.png",
            takeaway=["People mostly write when they are very happy or very angry.",
                      f"Wizz Air: {pc(w.overall_rating.eq(1).mean())} of post-Covid reviews are 1 out of 10.",
                      "Our definitions: satisfied = 7 or more, dissatisfied = 4 or less."],
            sub="Post-Covid Economy reviews, by airline", tag="Data", source=SRC)

# 9 data quality
miss = eco.groupby("group")[[c for c in eco.columns if c.startswith("sub_")]].apply(lambda x: x.isna().mean())
rows = []
for c, lab in [("sub_seat_comfort", "Seat comfort"), ("sub_cabin_staff_service", "Cabin staff"), ("sub_ground_service", "Ground service"),
               ("sub_value_for_money", "Value for money"), ("sub_food_and_beverages", "Food and drinks"), ("sub_inflight_entertainment", "Entertainment"),
               ("sub_wifi_and_connectivity", "Wi-Fi")]:
    rows.append([lab, pc(miss.loc["focal", c]), pc(miss.loc["low_cost", c]), pc(miss.loc["network", c])])
table_slide(prs, "Low-cost airlines skip entertainment and Wi-Fi: the map uses [[four sub-ratings]]",
            ["Sub-rating", "Missing, Wizz Air", "Missing, low-cost", "Missing, network"], rows,
            tag="Data", col_widths=[4.0, 2.7, 2.7, 2.7], size=14, source="Economy reviews, all periods. The first four sub-ratings are used for the map (docs/ASSUMPTIONS.md).")

# 10 methods
table_slide(prs, "Course methods, plus an [[AI layer]] to test the results",
            ["Question", "Course method", "Addition"],
            [["Where is Wizz Air?", "Relative PCA on sub-ratings (S5, TP 5)", "Post-Covid projection into the pre-Covid space"],
             ["What do reviews say?", "Topic model (S7, TP 7)", "STM with rating, group and period as covariates; LDA check"],
             ["Which drivers?", "Log-log regression (S3): here rating ~ topics", "Comparison with the sub-rating regression (LMG, random forest)"],
             ["Text and rating agree?", "Sentiment, dictionaries, Naive Bayes (S7)", "Hugging Face RoBERTa (S9), validated against the rating"],
             ["Monthly tracking", "Shiny dashboard (S6)", "\"What if\" simulation on the drivers"]],
            tag="Methods", col_widths=[2.6, 4.4, 5.0], size=14, source="Slides S3, S5, S7, S9; scripts R/03 to R/07 and python/05")

# 11 STM
image_slide(prs, "The topic model keeps [[K = 10]]", TF + "fig01_searchK_diagnostics.png",
            takeaway=["Corpus: " + nb(13045) + " reviews of the 12 competitors; Wizz Air is projected onto the model without influencing it.",
                      "K = 10: coherence close to K = 9, better held-out likelihood.",
                      "8 of 10 topics are stable; read T3 and T6 with caution."],
            sub="Best trade-off between coherence and fit", tag="Methods", source="stm::searchK, K from 6 to 16; outputs/topics/METHOD.md")

# 12 AI
rows = [["RoBERTa (Hugging Face)", fr(val.loc['transformer_roberta','accuracy'], 2), fr(val.loc['transformer_roberta','kappa'], 2), fr(val.loc['transformer_roberta','spearman_with_rating'], 2), "No training on our data"],
        ["VADER (dictionary)", fr(val.loc['lexicon_vader','accuracy'], 2), fr(val.loc['lexicon_vader','kappa'], 2), fr(val.loc['lexicon_vader','spearman_with_rating'], 2), "Fast, ignores context"],
        ["TF-IDF + logistic regression", fr(val.loc['tfidf_logreg_cv5','accuracy'], 2), fr(val.loc['tfidf_logreg_cv5','kappa'], 2), fr(val.loc['tfidf_logreg_cv5','spearman_with_rating'], 2), "Trained on the rating: a ceiling, not a like-for-like test"]]
table_slide(prs, "RoBERTa sentiment [[matches the rating]]",
            ["Method", "Accuracy", "Kappa", "Spearman", "Comment"], rows, sub="Without any training on our data",
            tag="Methods", col_widths=[3.4, 1.5, 1.2, 1.5, 4.5], size=14,
            source="3,849 Economy reviews (1,849 post-Covid, 2,000 random pre-Covid). Validated against the rating (proxy), not manual coding.")

# 13 satisfaction
image_slide(prs, f"Wizz Air: [[{pc(wz.share_satisfied)} satisfied]] after Covid, {rank_sat}th of {n_air}", PF + "02_satisfied_dissatisfied_shares_postcovid.png",
            takeaway=[f"Wizz Air: {fr(wz.mean_rating,1)}/10, {pc(wz.share_satisfied)} satisfied, {pc(wz.share_dissatisfied)} dissatisfied.",
                      f"Low-cost: {pc(g_lc.share_satisfied)} satisfied; network: {pc(g_nw.share_satisfied)}.",
                      "The whole market is harsh: the problem is not specific to Wizz Air.",
                      "Jet2 and Norwegian have fewer than 25 reviews."],
            sub="Close to Vueling; share of satisfied reviews by airline", tag="Results", source=SRC,
            notes="Stress that the whole market is harsh. The best-rated airline, Volotea, has 61% satisfied.")

# 14 map
image_slide(prs, "On the map, Wizz Air sits [[next to Vueling]]", PF + "04_relative_pca_map_postcovid.png",
            takeaway=["Axis 1 holds 96% of the variance: the four sub-ratings move together, so the map mostly measures an overall level.",
                      "Neighbours of Wizz Air: Vueling (distance 0.35), Austrian (1.00), Turkish (1.16).",
                      "Axis 2 is hard to interpret: no measured \"free position\"."],
            sub="The market reads mostly along a single axis", tag="Results", source=SRC + " Relative PCA on gaps to the market mean.",
            notes="Limitation to state clearly: the map is almost one-dimensional. This is an honest result, not a hidden flaw.")

# 15 drivers
image_slide(prs, "Crew and assistance raise the rating; [[cancellations and delays lower it]]", TF + "fig06_topic_drivers.png",
            takeaway=["+10 points of share for a topic goes with the rating gap shown (13,045 competitor reviews).",
                      "Associations, not causes: reviews are self-selected.",
                      "Most negative: ground service, cancellations and refunds, delays, lost baggage."],
            tag="Results", source="STM K = 10; rating ~ topics regression (deviation coding); outputs/topics/")

# 16 importance-performance
image_slide(prs, "Biggest gap: [[cancellations, refunds and customer service]]", P(FIG, "importance_performance.png"),
            takeaway=["+9 points more of the review content than at competitors.",
                      "Top: negative topics more present at Wizz Air (T10, T9, T7). Right: crew (T2) and assistance (T5), less present.",
                      "Cancellations and refunds: 14.6% of content before Covid, 31.1% after.",
                      "Crew (T2) is 3.7 points less present: -0.33 points of rating (T10: -0.27)."],
            sub="Importance of each topic for the rating, against Wizz Air's gap with competitors", tag="Results", source="outputs/topics/importance_performance.csv")

# 17 aspects
image_slide(prs, "Cancellations, delays and refunds are [[cited far more often]]", AF + "aspects_mentions.png",
            takeaway=[f"Cancellations and delays: {pc(a_cancel.share_mentions)} of Wizz Air reviews (low-cost: {pc(aspect('cancellations and delays','low_cost').share_mentions)}).",
                      f"Refunds and complaints: {pc(a_refund.share_mentions)}, mean rating {fr(a_refund.mean_rating_when_mentioned,1)} when cited.",
                      f"Baggage and fees: {pc(aspect('baggage and fees','Wizz Air').share_mentions)} against {pc(aspect('baggage and fees','low_cost').share_mentions)} for low-cost: fewer lost bags, more fee complaints.",
                      "A mention does not say whether the aspect is praised or criticised."],
            sub="Share of post-Covid reviews mentioning each aspect", tag="Results", source="outputs/ai/aspect_keywords.csv; dictionaries listed in the appendix")

# 18 causes
cm = pd.read_csv("outputs/topics/cause_mentions_post_covid.csv")
lab_cause = {"propre_remboursement_compensation": "Refund or compensation (airline-specific)",
             "propre_annulation_compagnie": "Cancellation by the airline (airline-specific)",
             "propre_frais_bagages": "Baggage fees (airline-specific)",
             "propre_technique_avion": "Technical problem (airline-specific)",
             "propre_service_client_injoignable": "Customer service unreachable (airline-specific)",
             "sectoriel_aeroport_securite_files": "Airport: security and queues (industry-wide)",
             "sectoriel_meteo": "Weather (industry-wide)",
             "sectoriel_greve_controle_aerien": "Strike or air traffic control (industry-wide)"}
piv = cm.pivot(index="cause", columns="group", values="share_mentioning")
rows = [[lab_cause[c], pc(piv.loc[c, "focal"], 1), pc(piv.loc[c, "low_cost"], 1), pc(piv.loc[c, "network"], 1)] for c in lab_cause]
table_slide(prs, "Causes cited are mostly [[internal to the airline]]",
            ["Cause cited in the text (post-Covid)", "Wizz Air", "Low-cost", "Network"], rows,
            sub="Strikes, weather and airports are rarely mentioned", tag="Results", col_widths=[6.6, 1.8, 1.8, 1.9], size=14,
            source="Phrase search in the raw text (cause_mentions_post_covid.csv); ignores negation and context: order of magnitude only.",
            notes="Answer to the guiding question: the drivers Wizz Air controls (cancellations, refunds, fees) dominate; strikes, weather and airports are rarely cited.")

# 19 guiding questions
bullets_slide(prs, "Answers to the [[five guiding questions]]", [
    "Beyond cheap: not yet; reviews contain no obvious strength to communicate, the promise of keeping its word must first be built",
    "Controlled or industry-wide: mostly controlled (cancellations, refunds, fees); strikes and weather appear in 1% of Wizz Air reviews",
    "Low-cost against network: little difference on sub-ratings; in the text, low-cost reviews talk more about fees, network reviews about meals and lost baggage",
    "Text against ratings: they agree on human service and value; the text also sees cancellations, delays, baggage and fees (no sub-rating)",
    "Three figures for the CMO: mean rating, share of dissatisfied, share of text on cancellations, refunds and customer service"],
    tag="Recommendations", source="outputs/topics/READING.md, outputs/ai/READING.md",
    notes="The CMO's three figures: the dashboard shows the first two; the third is read in the Topics and drivers tab.")

# 20 positioning
statement_slide(prs, "Recommended positioning: the low-cost that [[keeps its word]]",
    "For price-sensitive leisure travellers, Wizz Air is [[the low-cost airline that keeps its fares low, shows clear rules and helps you quickly when a flight changes]].",
    [f"Target: leisure travellers ({pc((ttypes.n.sum()-ttypes[ttypes.traveller_type=='Business'].n.sum())/ttypes.n.sum())} of Wizz Air reviews where the type is given)",
     "Frame of reference: European low-cost airlines (Ryanair, easyJet, Vueling), not network carriers",
     "Point of difference: reliability of its word (cancellations, refunds, assistance), still to be built",
     "Parity and proof: low prices and network; measurable commitments (refund time, rebooking) do not exist yet in the reviews"],
    tag="Recommendations", source="Synthesis of the analyses; traveller types: outputs/recommendation/",
    notes="This is a proposal to validate: reviews contain no obvious strength to communicate. The promise is credible only after the fixes.")

# 21 priorities
bullets_slide(prs, "Three repairs [[before any brand promise]]", [
    "Cancellations, refunds and customer service: the top topic, " + f"{pc(t10.wizz_share)} of review content; mean rating {fr(a_refund.mean_rating_when_mentioned,1)} when refunds are cited",
    "Delays and waiting: " + f"{pc(t7.wizz_share)} of the content; proactive communication and on-site assistance",
    "Baggage and boarding fees: " + f"{pc(t9.wizz_share)} of the content; rules that are clear before purchase",
    "Strengths to communicate now: few lost-baggage complaints " + f"({pc(t8.wizz_share)} against {pc(t8.competitor_share)}) and a crew appreciated when the flight goes well (8.3 out of 10 on 17 reviews: small sample)",
    "Competitors to attack: none stands out; Vueling (93% dissatisfied) is on par, Ryanair (76%) and easyJet (79%) stay heavily criticised; no reliable route-level detail"],
    tag="Recommendations", source="outputs/topics/, outputs/recommendation/. Orders of magnitude, not a causal decomposition.")

# 22 limits
bullets_slide(prs, "Limits: [[associations]] in self-selected reviews", [
    "Self-selected reviews: " + f"{pc(w.overall_rating.eq(1).mean())}" + " of post-Covid Wizz Air reviews are 1 out of 10; the replica site stops in March 2023",
    "Small samples: Jet2 (22), Norwegian (23), Vueling (61); few routes with enough reviews",
    "Missing ratings for low-cost airlines (entertainment, Wi-Fi): the map relies on four sub-ratings",
    "The topic model is learned on competitors: a Wizz Air-specific subject may be absorbed; T3 and T6 are unstable",
    "AI layer: model trained on tweets, validated against the rating and not manual coding; irony is poorly captured",
    "Validation: Wizz Air cancellation and complaint data, a customer survey, an A/B test of messages"],
    sub="To be validated with internal Wizz Air data", tag="Recommendations", source="outputs/topics/METHOD.md, outputs/ai/METHOD.md")

# 23 dashboard
dash_imgs = [P("outputs/dashboard", f) for f in ["dashboard_marche.jpg", "dashboard_topics.jpg"] if os.path.exists(P("outputs/dashboard", f))]
image_slide(prs, "The dashboard tracks [[3 figures]] a month", dash_imgs[0], framed=True,
            takeaway=["Mean rating, share of dissatisfied, gap with low-cost airlines: the CMO's 3 figures.",
                      "Six tabs: market, positioning, topics and drivers, head-to-head, simulation, notes.",
                      "Refreshable: rerun the crawl and cleaning, then reload the data."],
            sub="And simulates improvements", tag="Recommendations", source="app/ (Shiny); launch: shiny::runApp('app')")

# ---------------- appendix
section_slide(prs, "ANNEX", "[[Appendix]]", "Methodological details and additional results")

image_slide(prs, "The whole market lost points: [[Wizz Air -1.6, Lufthansa -3.2]]", P(FIG, "pre_post_change.png"),
            takeaway=[f"Wizz Air: {fr(wz_pre.mean_rating,1)} before, {fr(wz.mean_rating,1)} after.",
                      "Already the 2nd lowest before Covid (after Vueling).",
                      "Only Volotea improves (small pre-Covid sample: 152 reviews).",
                      "A change of level after 2021, not only a Wizz Air crisis."],
            sub="Mean rating before and after July 2021", tag="Appendix", source=SRC + " Before: before July 2021.")
image_slide(prs, "Wizz Air talks more about [[cancellations, fees and delays]]", P(FIG, "topic_gaps_wizz.png"),
            takeaway=[f"Cancellations, refunds, customer service: {pc(t10.wizz_share)} of content against {pc(t10.competitor_share)}.",
                      f"Delays: {pc(t7.wizz_share)} against {pc(t7.competitor_share)}. Fees: {pc(t9.wizz_share)} against {pc(t9.competitor_share)}. Lost baggage: {pc(t8.wizz_share)} against {pc(t8.competitor_share)}.",
                      "Cancellations and refunds: 14.6% before Covid, 31.1% after.",
                      "Crew (T2) is 3.7 points less present."],
            sub="Share gap of each topic, Wizz Air against competitors", tag="Appendix",
            source="Mean topic shares per review, post-Covid (244 Wizz Air, 1,605 competitor reviews). Share of content, not incident rate.")
nc = cov[cov.iloc[:, -1].astype(str).str.upper() == "TRUE"].label.tolist()
bullets_slide(prs, "The text adds what [[sub-ratings miss]]", [
    f"Variance explained: the 4 sub-ratings explain {pc(r2['subratings_only'])} of the rating; topics alone {pc(r2['topics_only'])}; both together {pc(r2['subratings_plus_topics'])}",
    "Dominant sub-ratings: value for money (34% of relative importance) and ground service (27%)",
    f"Not covered: {len(nc)} important topics have no sub-rating: " + "; ".join(x.lower() for x in nc),
    "Reading: a 4-question satisfaction survey would miss cancellations, delays and fees"],
    sub="Cancellations, delays, baggage and fees", tag="Appendix", source="outputs/topics/r2_text_vs_subratings.csv and topic_coverage.csv")
if len(dash_imgs) > 1:
    image_slide(prs, "The dashboard: [[topics and drivers]] tab", dash_imgs[1], framed=True, tag="Appendix", source="app/ (Shiny), real data")
image_slide(prs, "Sub-rating [[heatmap]], post-Covid", PF + "03_subrating_heatmap_postcovid.png", tag="Appendix", source=SRC)
image_slide(prs, "[[Pre/post-Covid]] shift in a single space", PF + "06_pre_post_map_arrows.png", tag="Appendix", source=SRC)
image_slide(prs, "Sub-ratings of [[Wizz Air]] and the two groups", P(FIG, "subratings_wizz_vs_groups.png"), tag="Appendix", source=SRC)
image_slide(prs, "Most probable [[terms]] of each topic", TF + "fig02_top_terms.png", tag="Appendix", source="STM K = 10; stems after stemming")
image_slide(prs, "Topic [[shares by airline]], post-Covid", TF + "fig03_topic_shares_airline_post.png", tag="Appendix", source="outputs/topics/topic_shares.csv")
image_slide(prs, "Sub-rating [[importance]]", TF + "fig08_subrating_drivers_lmg.png", sub="Regression, LMG and random forest", tag="Appendix", source="outputs/topics/subrating_drivers.csv")
rows = [[r.label, "yes" if r.stable else "no", fr(r.cor_lda, 2), fr(r.half_sample_cor, 2)] for r in rob.itertuples()]
table_slide(prs, "Topic [[robustness]]", ["Topic", "Stable", "LDA correlation", "Half-sample correlation"], rows,
            sub="LDA and half-sample checks", tag="Appendix", col_widths=[6.3, 1.4, 2.2, 2.2], size=12, source="outputs/topics/robustness_lda_halfsample.csv. Stable: both correlations exceed 0.5.")
image_slide(prs, "RoBERTa [[sentiment]] by airline", AF + "sentiment_by_airline.png", tag="Appendix", source="outputs/ai/sentiment_transformer.csv")
image_slide(prs, "Agreement between [[rating and text sentiment]]", AF + "confusion_rating_sentiment.png", tag="Appendix", source="Validation against the rating (proxy)")
d_n = len(div)
bullets_slide(prs, "Where text and rating [[diverge]], and why", [
    f"Scale: {d_n} reviews diverge clearly (the class opposite to the rating is the majority in the text)",
    "Explanations: incident blamed on the airport, service recovered after a problem, polite start but harsh verdict, irony",
    "Entry errors: a few high ratings with very negative text and non-recommendation suggest a scale-direction error",
    "Wizz Air post-Covid: the text confirms the rating; opposite-direction disagreement is very rare"],
    tag="Appendix", source="outputs/ai/divergences.csv, outputs/ai/READING.md")
rows = []
for a in asp_names:
    r = asp[(asp.aspect == a)].iloc[0]
    rows.append([a, r.terms[:100] + ("..." if len(r.terms) > 100 else "")])
table_slide(prs, "Aspect [[dictionaries]] used", ["Aspect", "Search expressions (excerpt)"], rows,
            tag="Appendix", col_widths=[3.2, 8.9], size=12, source="outputs/ai/aspect_keywords.csv")

finalize(prs)
os.makedirs(OUT, exist_ok=True)
path = P(OUT, "Wizz_Air_Marketing_Analytics.pptx")
prs.save(path)
print("OK", path, "slides:", len(prs.slides))
for wmsg in WARNINGS:
    print("WARN", wmsg)
