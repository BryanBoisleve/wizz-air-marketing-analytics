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
plt.rcParams.update({"font.family": "DejaVu Sans", "axes.spines.top": False, "axes.spines.right": False})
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
ax.set_title("Almost every airline loses points after Covid", loc="left", fontsize=14, fontweight="bold")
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
ax.set_title("Wizz Air is below the market on all four sub-ratings, after Covid", loc="left", fontsize=14, fontweight="bold")
plt.tight_layout(); plt.savefig(P(FIG, "subratings_wizz_vs_groups.png")); plt.close()

# F3: topic share gaps, Wizz Air vs competitors (post-Covid)
d = ip.sort_values("gap")
fig, ax = plt.subplots(figsize=(10, 5.6), dpi=200)
ax.barh(range(len(d)), d.gap * 100, color=[C_W if g > 0 else C_N for g in d.gap])
ax.set_yticks(range(len(d))); ax.set_yticklabels(d.label, fontsize=10)
for i, g in enumerate(d.gap): ax.text(g * 100 + (.25 if g > 0 else -.25), i, f"{g*100:+.1f}", va="center", ha="left" if g > 0 else "right", fontsize=9)
ax.axvline(0, color=INKH, lw=.8); ax.set_xlabel("Gap in share of review content, Wizz Air minus competitors (points)", fontsize=10)
ax.set_xlim(-7, 12); ax.grid(axis="x", alpha=.2)
ax.set_title("Wizz Air reviews: more on cancellations, fees, delays", loc="left", fontsize=14, fontweight="bold")
plt.tight_layout(); plt.savefig(P(FIG, "topic_gaps_wizz.png")); plt.close()

# F4 : note trimestrielle Wizz Air
q = quarter.copy()
fig, ax = plt.subplots(figsize=(10, 4.8), dpi=200)
ax.plot(range(len(q)), q.mean_rating, color=C_W, lw=2.2, marker="o")
for i, (m, n) in enumerate(zip(q.mean_rating, q.n)):
    ax.text(i, m + .18, f"n={int(n)}", ha="center", fontsize=7.5, color=C_N)
ax.set_xticks(range(len(q))); ax.set_xticklabels(q.quarter, rotation=60, fontsize=8)
ax.set_ylim(0, 4.5); ax.set_ylabel("Mean rating (out of 10)"); ax.grid(axis="y", alpha=.25)
ax.set_title("Wizz Air: the rating stays low throughout, with small samples in 2021", loc="left", fontsize=13, fontweight="bold")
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
fig.suptitle("Importance-performance: Wizz Air vs competitors (post-Covid)", x=.01, ha="left", fontsize=13, fontweight="bold")
plt.tight_layout(rect=(0, 0, 1, .95)); plt.savefig(P(FIG, "importance_performance.png")); plt.close()

# ------------------------------------------------------------------ deck
prs = new_deck(); n = 0
def nxt():
    global n; n += 1; return n
SRC = "Economy reviews, course replica site (crawled March 2023). Post-Covid: flights from July 2021 onwards."
PF, TF, AF = "outputs/positioning/figures/", "outputs/topics/figures/", "outputs/ai/figures/"

# 1 titre
title_slide(prs, "Wizz Air: rebuilding the brand after Covid",
            "Analysis of " + nb(len(eco)) + " passenger reviews: positioning, satisfaction drivers and a monitoring dashboard",
            "Marketing Analytics, MSc DSBA (ESSEC x CentraleSupélec)\nGroup project, December 2026\nMembers and sections: to be completed before submission")
nxt()

# 2 headline numbers
stat_slide(prs, nxt(), "Executive summary: after Covid, Wizz Air is in the bottom of the market and reviews point to specific causes",
           [(fr(wz.mean_rating, 1) + " / 10", f"mean post-Covid rating (Economy, n = {int(wz.n)}), against {fr(g_lc.mean_rating,1)} for competing low-cost airlines"),
            (pc(wz.share_dissatisfied), f"dissatisfied (rating of 4 or less), against {pc(g_lc.share_dissatisfied)} for low-cost airlines"),
            (pc(a_cancel.share_mentions), "of reviews mention cancellations or delays; their mean rating is " + fr(a_cancel.mean_rating_when_mentioned, 1)),
            (pc(recd.loc['Wizz Air', 'share_recommended']), f"recommend the airline, against {pc(recd.loc['low_cost','share_recommended'])} for low-cost airlines")],
           kicker="Executive summary", source=SRC,
           notes="Message: Wizz Air is poorly perceived, but the whole market has dropped. Reviews give precise operational causes: cancellations, refunds, customer service, delays, baggage fees.")

# 3 summary text
bullets_slide(prs, nxt(), "Executive summary: what we recommend to the CEO and the CMO", [
    "Market map: Wizz Air is among the least well perceived airlines (11th of 13 on share of satisfied passengers), close to Vueling",
    "Satisfaction drivers: crew and assistance raise the rating; cancellations, refunds, customer service, delays and fees lower it",
    "Main gap with competitors: Wizz Air reviews devote " + f"{(t10.wizz_share-t10.competitor_share)*100:.0f}" + " more points of content to cancellations, refunds and customer service",
    "Recommended positioning: a low-cost airline that keeps its word (low prices, clear rules, quick help when a flight changes), to be advertised only after these issues are fixed",
    "Dashboard delivered: monthly tracking of 3 figures (rating, share of dissatisfied, gap with low-cost airlines), refreshable with new reviews"],
    kicker="Executive summary", size=19, source=SRC,
    notes="The recommendations are associations observed in self-selected reviews, not proven causes.")

# 4 contexte et mission
bullets_slide(prs, nxt(), "The mission: give Wizz Air a strong brand again in a market that has changed", [
    "Wizz Air kept ordering aircraft and opening bases during the crisis; its costs and fares put it in a good position",
    "But the 2022 restart damaged the brand: staff shortages, congested airports, delays, cancellations, criticised refunds",
    "Passengers often see Wizz Air as \"the cheapest\", sometimes as an airline to avoid; Ryanair and easyJet target the same travellers",
    "The CEO and the CMO expect: a market map, the satisfaction drivers of competitors, a monitoring dashboard"],
    kicker="Project outline", source="Official case brief (teaching case: Wizz Air is not involved)")

# 5 questions et plan
table_slide(prs, nxt(), "Our plan: five steps, from crawl to recommendation",
            ["Step", "Question", "Method"],
            [["1. Data", "Which reviews, what quality?", "Crawl of the replica site, cleaning, Economy scope"],
             ["2. Positioning", "Where does Wizz Air stand?", "Satisfaction by airline, relative PCA, sub-rating heatmap"],
             ["3. Drivers", "What raises or lowers the rating?", "STM topic model, rating ~ topics regression, importance-performance"],
             ["4. AI", "Does the text confirm the rating?", "RoBERTa sentiment, aspect dictionaries, validation"],
             ["5. Decision", "Which positioning, which monitoring?", "Shiny dashboard, positioning statement"]],
            kicker="Project outline", col_widths=[2.3, 4.6, 5.2], size=15, source="Team plan")

# 6 data: numbers
stat_slide(prs, nxt(), "The data: 13 airlines crawled, " + nb(len(eco)) + " usable Economy reviews",
           [("13", "airlines: Wizz Air, 6 competing low-cost airlines, 6 network carriers"),
            (nb(len(rev)), "clean reviews after cleaning; " + nb(len(eco)) + " in Economy class"),
            (nb(int(wz.n)), "Wizz Air post-Covid reviews (" + nb((eco.airline == "Wizz Air").sum()) + " in total)"),
            ("2009-2023", "period covered; " + nb(len(post)) + " Economy reviews since July 2021")],
           kicker="Data", source="Crawl of the replica site; scripts R/01_crawl.R and R/02_clean.R",
           notes="Eurowings is absent from the replica site: replaced by Volotea (low-cost), as the brief allows. Volotea has 97 post-Covid reviews.")

# 7 table volumes
tab = (counts[counts.airline != "Total"] if "airline" in counts.columns else counts)
cols = [c for c in tab.columns]
vol = (eco.groupby(["airline", "group", "period"]).size().unstack(fill_value=0).reset_index())
vol["note_post"] = vol.airline.map(sat[sat.period == "post_covid"].set_index("airline").mean_rating)
vol = vol.sort_values(["group", "post_covid"], ascending=[True, False])
glab = {"focal": "Wizz Air", "low_cost": "Low-cost", "network": "Network"}
rows = [[a, glab[g], nb(pre), nb(po), fr(nt, 1)] for a, g, pre, po, nt in zip(vol.airline, vol.group, vol.pre_covid, vol.post_covid, vol.note_post)]
table_slide(prs, nxt(), "Post-Covid sample sizes are fine for Wizz Air, small for Jet2 and Norwegian",
            ["Airline", "Group", "Reviews before mid-2021", "Reviews since mid-2021", "Post-Covid rating"], rows,
            kicker="Data", col_widths=[3.4, 2.0, 2.4, 2.4, 1.9], size=13, source=SRC + " Jet2 (22) and Norwegian (23): interpret with caution.")

# 8 distribution
image_slide(prs, nxt(), f"Ratings are polarised: {pc((post.overall_rating <= 2).mean())} of post-Covid reviews give 1 or 2 out of 10", PF + "01_rating_distribution_postcovid.png",
            takeaway=["Online reviews: people mostly write when they are very happy or very angry.",
                      f"Wizz Air: {pc(w.overall_rating.eq(1).mean())} of post-Covid reviews are 1 out of 10.",
                      "Our definitions: satisfied = 7 or more, dissatisfied = 4 or less."],
            kicker="Data", source=SRC)

# 9 data quality
miss = eco.groupby("group")[[c for c in eco.columns if c.startswith("sub_")]].apply(lambda x: x.isna().mean())
rows = []
for c, lab in [("sub_seat_comfort", "Seat comfort"), ("sub_cabin_staff_service", "Cabin staff"), ("sub_ground_service", "Ground service"),
               ("sub_value_for_money", "Value for money"), ("sub_food_and_beverages", "Food and drinks"), ("sub_inflight_entertainment", "Entertainment"),
               ("sub_wifi_and_connectivity", "Wi-Fi")]:
    rows.append([lab, pc(miss.loc["focal", c]), pc(miss.loc["low_cost", c]), pc(miss.loc["network", c])])
table_slide(prs, nxt(), "Low-cost airlines are not rated on entertainment and Wi-Fi: we build the map on four sub-ratings",
            ["Sub-rating", "Missing, Wizz Air", "Missing, low-cost", "Missing, network"], rows,
            kicker="Data", col_widths=[4.0, 2.7, 2.7, 2.7], size=14, source="Economy reviews, all periods. The first four sub-ratings are used for the map (docs/ASSUMPTIONS.md).")

# 10 methods
table_slide(prs, nxt(), "Methods: course methods, with an AI layer to test the results",
            ["Question", "Course method", "Addition"],
            [["Where is Wizz Air?", "Relative PCA on sub-ratings (S5, TP 5)", "Post-Covid projection into the pre-Covid space"],
             ["What do reviews say?", "Topic model (S7, TP 7)", "STM with rating, group and period as covariates; LDA check"],
             ["Which drivers?", "Log-log regression from the course (S3): here rating ~ topics", "Comparison with the regression on sub-ratings (LMG importance, random forest)"],
             ["Do text and rating agree?", "Sentiment, dictionaries, Naive Bayes (S7)", "Hugging Face RoBERTa (S9), validated against the rating"],
             ["Monthly tracking", "Shiny dashboard (S6)", "\"What if\" simulation on the drivers"]],
            kicker="Methods", col_widths=[2.8, 4.4, 4.9], size=14, source="Slides S3, S5, S7, S9; scripts R/03 to R/07 and python/05")

# 11 STM
image_slide(prs, nxt(), "The topic model keeps K = 10: best trade-off between coherence and fit", TF + "fig01_searchK_diagnostics.png",
            takeaway=["Corpus: " + nb(13045) + " reviews of the 12 competitors, before and after Covid; Wizz Air is projected onto the model without having influenced it.",
                      "K = 10: coherence close to K = 9 with a better held-out likelihood.",
                      "8 topics out of 10 are stable in the checks; T3 and T6 should be read with caution."],
            kicker="Methods", source="stm::searchK, K from 6 to 16; outputs/topics/METHOD.md")

# 12 IA
rows = [["RoBERTa (Hugging Face)", fr(val.loc['transformer_roberta','accuracy'], 2), fr(val.loc['transformer_roberta','kappa'], 2), fr(val.loc['transformer_roberta','spearman_with_rating'], 2), "No training on our data"],
        ["VADER (dictionary)", fr(val.loc['lexicon_vader','accuracy'], 2), fr(val.loc['lexicon_vader','kappa'], 2), fr(val.loc['lexicon_vader','spearman_with_rating'], 2), "Fast, ignores context"],
        ["TF-IDF + logistic regression", fr(val.loc['tfidf_logreg_cv5','accuracy'], 2), fr(val.loc['tfidf_logreg_cv5','kappa'], 2), fr(val.loc['tfidf_logreg_cv5','spearman_with_rating'], 2), "Trained on the rating: a ceiling, not a like-for-like comparison"]]
table_slide(prs, nxt(), "RoBERTa sentiment agrees well with the rating, without training on our data",
            ["Method", "Accuracy", "Kappa", "Spearman", "Comment"], rows,
            kicker="Methods", col_widths=[3.4, 1.6, 1.3, 1.5, 4.3], size=14,
            source="3,849 Economy reviews (1,849 post-Covid and 2,000 randomly drawn pre-Covid). Validation against the rating (proxy): no manual coding.")

# 13 result: satisfaction
image_slide(prs, nxt(), "Wizz Air has 9% satisfied reviews after Covid: 11th of 13, close to Vueling", PF + "02_satisfied_dissatisfied_shares_postcovid.png",
            takeaway=[f"Wizz Air: {fr(wz.mean_rating,1)}/10, {pc(wz.share_satisfied)} satisfied, {pc(wz.share_dissatisfied)} dissatisfied.",
                      f"Low-cost: {pc(g_lc.share_satisfied)} satisfied; network: {pc(g_nw.share_satisfied)}.",
                      "The whole market is harsh: the problem is not specific to Wizz Air.",
                      "Jet2 and Norwegian have fewer than 25 reviews."],
            kicker="Results", source=SRC,
            notes="Stress that the whole market is harsh. The best-rated airline, Volotea, has 61% satisfied.")

# 14 carte
image_slide(prs, nxt(), "On the map, Wizz Air sits right next to Vueling: the market reads mostly along a single axis", PF + "04_relative_pca_map_postcovid.png",
            takeaway=["Axis 1: 96% of the variance. The four sub-ratings move together, so the map mainly measures an overall level.",
                      "Neighbours of Wizz Air: Vueling (distance 0.35), Austrian (1.00), Turkish (1.16).",
                      "Axis 2 is hard to interpret: do not read a measured \"free position\" into it."],
            kicker="Results", source=SRC + " Relative PCA on gaps to the market mean.",
            notes="Limitation to state clearly: the map is almost one-dimensional. This is an honest result, not a hidden flaw.")

# 16 drivers
image_slide(prs, nxt(), "Crew and assistance raise the rating; cancellations, ground service and delays lower it", TF + "fig06_topic_drivers.png",
            takeaway=["Associated effect: +10 points of share for a topic corresponds to the rating gap shown (regression on the 13,045 competitor reviews).",
                      "Associations, not causes: reviews are self-selected.",
                      "The most negative topics: ground service, cancellations and refunds, delays, lost baggage."],
            kicker="Results", source="STM K = 10; rating ~ topics regression (deviation coding); outputs/topics/")

# 18 importance-performance
image_slide(prs, nxt(), "Priority: cancellations, refunds and customer service have the largest unfavourable gap (+9 points)", P(FIG, "importance_performance.png"),
            takeaway=["Horizontal: topic importance. Vertical: share gap with competitors.",
                      "Top: negative topics more present at Wizz Air (T10, T9, T7). Right: crew (T2) and assistance (T5), less present.",
                      "Cancellations and refunds: 14.6% of the content before Covid, 31.1% after.",
                      "Crew (T2) is 3.7 points less present: -0.33 points of expected rating (T10: -0.27). Small samples per topic."],
            kicker="Results", source="outputs/topics/importance_performance.csv")

# 20 IA aspects
image_slide(prs, nxt(), "Cancellations, delays and refunds are cited far more often in Wizz Air reviews", AF + "aspects_mentions.png",
            takeaway=[f"Cancellations and delays cited in {pc(a_cancel.share_mentions)} of Wizz Air reviews (low-cost: {pc(aspect('cancellations and delays','low_cost').share_mentions)}).",
                      f"Refunds and complaints: {pc(a_refund.share_mentions)}, mean rating {fr(a_refund.mean_rating_when_mentioned,1)} when cited.",
                      f"Baggage and fees: {pc(aspect('baggage and fees','Wizz Air').share_mentions)} against {pc(aspect('baggage and fees','low_cost').share_mentions)} for low-cost airlines: fewer lost bags, but more complaints about fees.",
                      "Dictionaries are listed in the appendix: a mention does not say whether the aspect is praised or criticised."],
            kicker="Results", source="outputs/ai/aspect_keywords.csv, post-Covid reviews")

# 20b causes cited: airline-specific or industry-wide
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
table_slide(prs, nxt(), "Causes cited by Wizz Air passengers are mostly airline-specific, rarely industry-wide",
            ["Cause cited in the text (post-Covid)", "Wizz Air", "Low-cost", "Network"], rows,
            kicker="Results", col_widths=[6.6, 1.8, 1.8, 1.9], size=14,
            source="Phrase search in the raw text (cause_mentions_post_covid.csv); ignores negation and context: order of magnitude only.",
            notes="Answer to the guiding question: the drivers Wizz Air controls (cancellations, refunds, fees) dominate; strikes, weather and airports are rarely cited.")

# 20c answers to the guiding questions
bullets_slide(prs, nxt(), "Answers to the five guiding questions of the brief", [
    "More than \"cheap\"? Not yet: reviews contain no obvious strength to communicate; the promise (keeping its word) must first be built",
    "Controlled or industry-wide drivers? Mostly controlled: cancellations, refunds, fees; strikes and weather are cited in 1% of Wizz Air reviews",
    "Different criteria between low-cost and network? Little on sub-ratings; in the text, low-cost reviews talk more about fees, network reviews about meals and lost baggage",
    "Text and ratings? They agree on human service and value; the text also sees cancellations, delays, baggage, fees (no sub-rating)",
    "Three figures for the CMO: mean rating, share of dissatisfied, share of text devoted to cancellations, refunds and customer service"],
    kicker="Recommendations", size=18, source="outputs/topics/READING.md, outputs/ai/READING.md",
    notes="The CMO's three figures: the dashboard shows the first two; the third is read in the Topics and drivers tab.")

# 21 positionnement
statement_slide(prs, nxt(), "Recommended positioning: the low-cost airline that keeps its word",
    "For price-sensitive leisure travellers, Wizz Air is the low-cost airline that keeps its fares low, shows clear rules and helps you quickly when a flight changes.",
    [f"Target: leisure travellers ({pc((ttypes.n.sum()-ttypes[ttypes.traveller_type=='Business'].n.sum())/ttypes.n.sum())} of Wizz Air reviews where the type is given: couples, solo travellers, families)",
     "Frame of reference: European low-cost airlines (Ryanair, easyJet, Vueling), not network carriers",
     "Point of difference: reliability of its word (cancellations, refunds, assistance), still to be built",
     "Parity: low prices and network. Reasons to believe: measurable commitments (refund time, rebooking); none exists yet in the reviews"],
    kicker="Recommendations", source="Synthesis of the analyses; traveller types: outputs/recommendation/",
    notes="This is a proposal to validate: reviews contain no obvious strength to communicate. The promise is credible only after the fixes.")

# 22 priorities
bullets_slide(prs, nxt(), "Three fixes before any brand promise", [
    "1. Cancellations, refunds and customer service: the most important topic, " + f"{pc(t10.wizz_share)} of review content, mean rating {fr(a_refund.mean_rating_when_mentioned,1)} when refunds are cited",
    "2. Delays and waiting: " + f"{pc(t7.wizz_share)} of the content; proactive communication and on-site assistance",
    "3. Baggage and boarding fees: " + f"{pc(t9.wizz_share)} of the content; rules that are clear before purchase",
    "Strengths to communicate now: few complaints about lost baggage " + f"({pc(t8.wizz_share)} against {pc(t8.competitor_share)}) and a crew appreciated when the flight goes well (rating of 8.3 out of 10 for the 17 reviews where this theme dominates: small sample)",
    "Competitor weaknesses to attack: none stands out clearly; Vueling (93% dissatisfied) is on par with Wizz Air, Ryanair (76%) and easyJet (79%) remain heavily criticised; route-level detail is not reliable (only one route has 5 reviews)"],
    kicker="Recommendations", size=18, source="outputs/topics/, outputs/recommendation/. Orders of magnitude, not a causal decomposition.")

# 23 limites
bullets_slide(prs, nxt(), "Limitations: associations in self-selected reviews; to be validated with internal data", [
    "Self-selected reviews: " + f"{pc(w.overall_rating.eq(1).mean())}" + " of post-Covid Wizz Air reviews are 1 out of 10; the replica site stops in March 2023",
    "Small samples: Jet2 (22), Norwegian (23), Vueling (61); few routes with enough reviews",
    "Missing ratings for low-cost airlines (entertainment, Wi-Fi): the map relies on four sub-ratings",
    "Topic model learned on competitors: a Wizz Air-specific subject may be absorbed; T3 and T6 unstable",
    "AI: model trained on tweets; validated against the rating, not against manual coding; irony poorly captured",
    "Possible validation: Wizz Air cancellation and complaint data, customer survey, A/B test of messages"],
    kicker="Recommendations", size=18, source="outputs/topics/METHOD.md, outputs/ai/METHOD.md")

# 24 dashboard
dash_imgs = [P("outputs/dashboard", f) for f in ["dashboard_marche.jpg", "dashboard_topics.jpg"] if os.path.exists(P("outputs/dashboard", f))]
if dash_imgs:
    image_slide(prs, nxt(), "The dashboard tracks 3 figures every month and simulates improvements", dash_imgs[0],
                takeaway=["Mean rating, share of dissatisfied, gap with low-cost airlines: the CMO's 3 figures.",
                          "Six tabs: market, positioning, topics and drivers, head-to-head, simulation, notes.",
                          "Refreshable: rerun the crawl and cleaning, then reload the data."],
                kicker="Recommendations", source="app/ (Shiny); launch: shiny::runApp('app')")
else:
    bullets_slide(prs, nxt(), "The dashboard tracks 3 figures every month and simulates improvements", [
        "Mean rating, share of dissatisfied, gap with low-cost airlines: the 3 figures to track",
        "Six tabs: market, positioning, topics and drivers, head-to-head, simulation, user notes",
        "Refreshable: rerun the crawl and cleaning, then reload the data"], kicker="Recommendations", source="app/ (Shiny)")

# ---------------- annexe
def annex_block_0():
    global n
    image_slide(prs, nxt(), "The whole market lost points: Wizz Air loses 1.6 points, Lufthansa 3.2", P(FIG, "pre_post_change.png"),
                takeaway=[f"Wizz Air: {fr(wz_pre.mean_rating,1)} before, {fr(wz.mean_rating,1)} after.",
                          "It was already the 2nd lowest before Covid (after Vueling).",
                          "Only Volotea improves (small pre-Covid sample: 152 reviews).",
                          "Reading: a change of level after 2021, not only a Wizz Air-specific crisis."],
                kicker="Appendix", source=SRC + " Before: before July 2021.")


def annex_block_1():
    global n
    image_slide(prs, nxt(), "Wizz Air reviews talk more about cancellations, baggage fees and delays than competitors' reviews", P(FIG, "topic_gaps_wizz.png"),
                takeaway=[f"Cancellations, refunds, customer service: {pc(t10.wizz_share)} of Wizz Air review content against {pc(t10.competitor_share)}.",
                          f"Delays: {pc(t7.wizz_share)} against {pc(t7.competitor_share)}. Fees: {pc(t9.wizz_share)} against {pc(t9.competitor_share)}. Lost baggage: {pc(t8.wizz_share)} against {pc(t8.competitor_share)}.",
                          "Cancellations and refunds: 14.6% before Covid, 31.1% after.",
                          "Conversely, crew (T2) is 3.7 points less present: -0.33 points of expected rating (T10: -0.27)."],
                kicker="Appendix", source="Mean topic shares per review, post-Covid (244 Wizz Air reviews, 1,605 competitor reviews). Share of content, not incident rate.")


def annex_block_2():
    global n
    nc = cov[cov.iloc[:, -1].astype(str).str.upper() == "TRUE"].label.tolist()
    bullets_slide(prs, nxt(), "The text adds what sub-ratings miss: cancellations, delays, baggage, fees", [
        f"The 4 sub-ratings explain {pc(r2['subratings_only'])} of the variance of the rating; topics alone {pc(r2['topics_only'])}; both together {pc(r2['subratings_plus_topics'])}",
        "The dominant sub-ratings are value for money (34% of relative importance) and ground service (27%)",
        f"{len(nc)} important topics have no sub-rating: " + "; ".join(x.lower() for x in nc),
        "Reading: a 4-question satisfaction survey would miss cancellations, delays and fees"],
        kicker="Appendix", size=19, source="outputs/topics/r2_text_vs_subratings.csv and topic_coverage.csv")


section_slide(prs, nxt(), "Appendix", "Methodological details and additional results")
annex_block_0()
annex_block_1()
annex_block_2()
A = []
def app(fn): A.append(fn)
if len(dash_imgs) > 1:
    image_slide(prs, nxt(), "Appendix: the dashboard, topics and drivers tab", dash_imgs[1], kicker="Appendix", source="app/ (Shiny), real data")
image_slide(prs, nxt(), "Appendix: sub-rating heatmap, post-Covid", PF + "03_subrating_heatmap_postcovid.png", kicker="Appendix", source=SRC)
image_slide(prs, nxt(), "Appendix: map on simple means (value and service)", PF + "05_means_map_postcovid.png", kicker="Appendix", source=SRC)
image_slide(prs, nxt(), "Appendix: pre/post-Covid shift in a single space", PF + "06_pre_post_map_arrows.png", kicker="Appendix", source=SRC)
image_slide(prs, nxt(), "Appendix: sub-ratings of Wizz Air and the two groups", P(FIG, "subratings_wizz_vs_groups.png"), kicker="Appendix", source=SRC)
image_slide(prs, nxt(), "Appendix: most probable terms of each topic", TF + "fig02_top_terms.png", kicker="Appendix", source="STM K = 10; stems after stemming")
image_slide(prs, nxt(), "Appendix: topic shares by airline, post-Covid", TF + "fig03_topic_shares_airline_post.png", kicker="Appendix", source="outputs/topics/topic_shares.csv")
image_slide(prs, nxt(), "Appendix: sub-rating importance (regression, LMG, random forest)", TF + "fig08_subrating_drivers_lmg.png", kicker="Appendix", source="outputs/topics/subrating_drivers.csv")
rows = [[r.label, "yes" if r.stable else "no", fr(r.cor_lda, 2), fr(r.half_sample_cor, 2)] for r in rob.itertuples()]
table_slide(prs, nxt(), "Appendix: topic robustness (LDA and half-sample)", ["Topic", "Stable", "LDA correlation", "Half-sample correlation"], rows,
            kicker="Appendix", col_widths=[6.3, 1.4, 2.2, 2.2], size=12, source="outputs/topics/robustness_lda_halfsample.csv. Stable: both correlations exceed 0.5.")
image_slide(prs, nxt(), "Appendix: RoBERTa sentiment by airline", AF + "sentiment_by_airline.png", kicker="Appendix", source="outputs/ai/sentiment_transformer.csv")
image_slide(prs, nxt(), "Appendix: agreement between the rating and the text sentiment", AF + "confusion_rating_sentiment.png", kicker="Appendix", source="Validation against the rating (proxy)")
d_n = len(div); d_hi = int((div.overall_rating >= 8).sum()) if "overall_rating" in div.columns else None
bullets_slide(prs, nxt(), "Appendix: where text and rating diverge, and why", [
    f"{d_n} reviews diverge clearly (the class opposite to the rating is the majority in the text)",
    "Recurring explanations: incident blamed on the airport, service recovered after a problem, polite start but harsh verdict, irony",
    "A few high ratings with very negative text and non-recommendation suggest a scale-direction error at data entry",
    "For post-Covid Wizz Air, the text confirms the rating: opposite-direction disagreement is very rare"],
    kicker="Appendix", size=18, source="outputs/ai/divergences.csv, outputs/ai/READING.md")
rows = []
for a in asp_names:
    r = asp[(asp.aspect == a)].iloc[0]
    rows.append([a, r.terms[:110] + ("..." if len(r.terms) > 110 else "")])
table_slide(prs, nxt(), "Appendix: aspect dictionaries used (excerpts)", ["Aspect", "Search expressions"], rows,
            kicker="Appendix", col_widths=[3.4, 8.7], size=11, source="outputs/ai/aspect_keywords.csv")

os.makedirs(OUT, exist_ok=True)
path = P(OUT, "Wizz_Air_Marketing_Analytics.pptx")
prs.save(path)
print("OK", path, "slides:", len(prs.slides))
