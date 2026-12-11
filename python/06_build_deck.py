"""Construit le deck final (PPTX, 16:9) à partir des sorties de outputs/. Tous les chiffres sont lus dans les CSV.
Usage (racine du projet) : .venv/bin/python python/06_build_deck.py
Sortie : outputs/deck/Wizz_Air_Marketing_Analytics.pptx (+ figures maison dans outputs/deck/figures/).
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
    return f"{x:.{d}f}".replace(".", ",")
def pc(x, d=0):
    return f"{100*x:.{d}f}".replace(".", ",") + " %"
def nb(x):
    return f"{int(x):,}".replace(",", " ")

# ------------------------------------------------------------------ données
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
a_cancel = aspect("annulations et retards", "Wizz Air")
a_refund = aspect("remboursements et réclamations", "Wizz Air")
t10 = ip[ip.topic == 10].iloc[0]; t7 = ip[ip.topic == 7].iloc[0]; t9 = ip[ip.topic == 9].iloc[0]; t8 = ip[ip.topic == 8].iloc[0]
top_unfav = ip.sort_values("gap", ascending=False).head(3)

# ------------------------------------------------------------------ figures maison
plt.rcParams.update({"font.family": "DejaVu Sans", "axes.spines.top": False, "axes.spines.right": False})
def colour(g, a):
    return C_W if a == "Wizz Air" else (C_L if g == "low_cost" else C_N)

# F1 : évolution pré/post par compagnie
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
ax.set_xlabel("Note moyenne sur 10 (cercle vide : avant mi-2021, point plein : après)", fontsize=10)
ax.set_title("Toutes les compagnies perdent des points après le Covid", loc="left", fontsize=14, fontweight="bold")
ax.grid(axis="x", alpha=.25); ax.set_xlim(1, 7)
plt.tight_layout(); plt.savefig(P(FIG, "evolution_pre_post.png")); plt.close()

# F2 : sous-notes Wizz vs groupes
core = ["sub_seat_comfort", "sub_cabin_staff_service", "sub_ground_service", "sub_value_for_money"]
lab4 = ["Confort du siège", "Personnel de cabine", "Service au sol", "Rapport qualité-prix"]
sg = subs.set_index("grp")
fig, ax = plt.subplots(figsize=(10, 5.4), dpi=200)
x = np.arange(4); wdt = .26
for k, (g, col, nm) in enumerate([("Wizz Air", C_W, "Wizz Air"), ("low_cost", C_L, "Low-cost concurrentes"), ("network", C_N, "Compagnies réseau")]):
    vals = [sg.loc[g, c] for c in core]
    b = ax.bar(x + (k - 1) * wdt, vals, wdt, color=col, label=nm)
    for xi, v in zip(x + (k - 1) * wdt, vals): ax.text(xi, v + .04, fr(v, 1), ha="center", fontsize=9)
ax.set_xticks(x); ax.set_xticklabels(lab4, fontsize=11); ax.set_ylabel("Sous-note moyenne (sur 5)")
ax.set_ylim(0, 3.6); ax.legend(frameon=False, loc="upper right", fontsize=10)
ax.set_title("Wizz Air est sous le marché sur les quatre sous-notes, après le Covid", loc="left", fontsize=14, fontweight="bold")
plt.tight_layout(); plt.savefig(P(FIG, "sous_notes_wizz_vs_groupes.png")); plt.close()

# F3 : écarts de parts de topics Wizz vs concurrents (post-Covid)
d = ip.sort_values("gap")
fig, ax = plt.subplots(figsize=(10, 5.6), dpi=200)
ax.barh(range(len(d)), d.gap * 100, color=[C_W if g > 0 else C_N for g in d.gap])
ax.set_yticks(range(len(d))); ax.set_yticklabels(d.label, fontsize=10)
for i, g in enumerate(d.gap): ax.text(g * 100 + (.25 if g > 0 else -.25), i, f"{g*100:+.1f}".replace(".", ","), va="center", ha="left" if g > 0 else "right", fontsize=9)
ax.axvline(0, color=INKH, lw=.8); ax.set_xlabel("Écart de part de contenu des avis, Wizz Air moins concurrents (points)", fontsize=10)
ax.set_xlim(-7, 12); ax.grid(axis="x", alpha=.2)
ax.set_title("Les avis Wizz Air parlent davantage d'annulations, de frais et de retards", loc="left", fontsize=14, fontweight="bold")
plt.tight_layout(); plt.savefig(P(FIG, "ecarts_topics_wizz.png")); plt.close()

# F4 : note trimestrielle Wizz Air
q = quarter.copy()
fig, ax = plt.subplots(figsize=(10, 4.8), dpi=200)
ax.plot(range(len(q)), q.mean_rating, color=C_W, lw=2.2, marker="o")
for i, (m, n) in enumerate(zip(q.mean_rating, q.n)):
    ax.text(i, m + .18, f"n={int(n)}", ha="center", fontsize=7.5, color=C_N)
ax.set_xticks(range(len(q))); ax.set_xticklabels(q.quarter, rotation=60, fontsize=8)
ax.set_ylim(0, 4.5); ax.set_ylabel("Note moyenne (sur 10)"); ax.grid(axis="y", alpha=.25)
ax.set_title("Wizz Air : la note reste basse sur toute la période, avec de petits effectifs en 2021", loc="left", fontsize=13, fontweight="bold")
plt.tight_layout(); plt.savefig(P(FIG, "wizz_note_trimestrielle.png")); plt.close()


# F5 : matrice importance-performance (redessinée : légende complète)
m = ip.merge(drv[["topic", "coef"]], on="topic")
fig, (ax, axl) = plt.subplots(1, 2, figsize=(11, 5.6), dpi=200, gridspec_kw={"width_ratios": [1.5, 1]})
for _, r in m.iterrows():
    unfav = (r.gap > 0 and r.coef < 0) or (r.gap < 0 and r.coef > 0)
    ax.scatter(r.importance, r.gap * 100, s=60 + 2600 * r.wizz_share, color=C_W if unfav else C_L, alpha=.78, edgecolors="white", lw=1)
    ax.text(r.importance + .035, r.gap * 100 + .35, f"T{int(r.topic)}", fontsize=10, fontweight="bold")
ax.axhline(0, color=INKH, lw=.8)
ax.set_xlabel("Importance du topic pour la note (0 à 1)", fontsize=10)
ax.set_ylabel("Écart de part : Wizz Air moins concurrentes (points)", fontsize=10)
ax.set_xlim(0, 1.15); ax.grid(alpha=.2)
axl.axis("off")
axl.text(0, 1.0, "Topics", fontsize=11, fontweight="bold", va="top")
for i, r in m.sort_values("topic").iterrows():
    axl.text(0, .93 - .075 * (int(r.topic) - 1), f"T{int(r.topic)}  {r.label}", fontsize=9, va="top")
axl.scatter([.02], [-.02], s=70, color=C_W); axl.text(.07, -.02, "Défavorable à Wizz Air", fontsize=9, va="center")
axl.scatter([.02], [-.10], s=70, color=C_L); axl.text(.07, -.10, "Favorable ou neutre", fontsize=9, va="center")
axl.text(0, -.18, "Taille de la bulle : part du topic chez Wizz Air", fontsize=8.5, color="#5B6370")
axl.set_xlim(0, 1); axl.set_ylim(-.25, 1.02)
fig.suptitle("Importance-performance : Wizz Air face aux concurrentes (post-Covid)", x=.01, ha="left", fontsize=13, fontweight="bold")
plt.tight_layout(rect=(0, 0, 1, .95)); plt.savefig(P(FIG, "importance_performance.png")); plt.close()

# ------------------------------------------------------------------ deck
prs = new_deck(); n = 0
def nxt():
    global n; n += 1; return n
SRC = "Avis Economy, site réplique du cours (collecte mars 2023). Post-Covid : vols de juillet 2021 et après."
PF, TF, AF = "outputs/positioning/figures/", "outputs/topics/figures/", "outputs/ai/figures/"

# 1 titre
title_slide(prs, "Wizz Air : reconstruire la marque après le Covid",
            "Analyse de " + nb(len(eco)) + " avis passagers : positionnement, moteurs de satisfaction et dashboard de veille",
            "Marketing Analytics, MSc DSBA (ESSEC x CentraleSupélec)\nProjet de groupe, décembre 2026\nMembres et sections : à compléter avant le dépôt")
nxt()

# 2 synthèse chiffrée
stat_slide(prs, nxt(), "Synthèse : après le Covid, Wizz Air est dans le bas du marché et les avis pointent des causes précises",
           [(fr(wz.mean_rating, 1) + " / 10", f"note moyenne post-Covid (Economy, n = {int(wz.n)}), contre {fr(g_lc.mean_rating,1)} chez les low-cost concurrentes"),
            (pc(wz.share_dissatisfied), f"d'insatisfaits (note de 4 ou moins), contre {pc(g_lc.share_dissatisfied)} chez les low-cost"),
            (pc(a_cancel.share_mentions), "des avis citent annulations ou retards ; ils ont une note moyenne de " + fr(a_cancel.mean_rating_when_mentioned, 1)),
            (pc(recd.loc['Wizz Air', 'share_recommended']), f"recommandent la compagnie, contre {pc(recd.loc['low_cost','share_recommended'])} pour les low-cost")],
           kicker="Synthèse", source=SRC,
           notes="Message : Wizz Air est mal perçue, mais tout le marché a chuté. Les avis donnent des causes opérationnelles précises : annulations, remboursements, service client, retards, frais de bagages.")

# 3 synthèse texte
bullets_slide(prs, nxt(), "Synthèse : ce que nous recommandons au CEO et au CMO", [
    "Carte du marché : Wizz Air est parmi les compagnies les moins bien perçues (11e sur 13 en part de satisfaits), proche de Vueling",
    "Moteurs de satisfaction : l'équipage et l'assistance font monter la note ; annulations, remboursements, service client, retards et frais la font baisser",
    "Écart principal avec les concurrents : les avis Wizz Air consacrent " + f"{(t10.wizz_share-t10.competitor_share)*100:.0f}".replace(".", ",") + " points de plus de contenu aux annulations, remboursements et service client",
    "Positionnement conseillé : un low-cost qui tient sa parole (prix bas, règles claires, aide rapide quand un vol change), à n'afficher qu'après avoir réparé ces points",
    "Dashboard livré : suivi mensuel de 3 chiffres (note, part d'insatisfaits, écart avec les low-cost), rafraîchissable avec de nouveaux avis"],
    kicker="Synthèse", size=19, source=SRC,
    notes="Les recommandations sont des associations observées dans des avis auto-sélectionnés, pas des causes démontrées.")

# 4 contexte et mission
bullets_slide(prs, nxt(), "La mission : redonner une marque forte à Wizz Air dans un marché qui a changé", [
    "Wizz Air a continué à commander des avions et à ouvrir des bases pendant la crise ; ses coûts et ses tarifs la placent bien",
    "Mais le redémarrage de 2022 a dégradé la marque : personnel manquant, aéroports saturés, retards, annulations, remboursements critiqués",
    "Les passagers voient souvent Wizz Air comme « le moins cher », parfois comme une compagnie à éviter ; Ryanair et easyJet visent les mêmes voyageurs",
    "Le CEO et le CMO attendent : une carte du marché, les moteurs de satisfaction des concurrents, un dashboard de veille"],
    kicker="Plan du projet", source="Brief officiel du cas (cas pédagogique : Wizz Air n'est pas impliquée)")

# 5 questions et plan
table_slide(prs, nxt(), "Notre plan : cinq étapes, du crawl à la recommandation",
            ["Étape", "Question", "Méthode"],
            [["1. Données", "Quels avis, quelle qualité ?", "Crawl du site réplique, nettoyage, périmètre Economy"],
             ["2. Positionnement", "Où se situe Wizz Air ?", "Satisfaction par compagnie, ACP relative, heatmap des sous-notes"],
             ["3. Moteurs", "Qu'est-ce qui fait monter ou baisser la note ?", "Topic model STM, régression note ~ topics, importance-performance"],
             ["4. IA", "Le texte confirme-t-il la note ?", "Sentiment RoBERTa, dictionnaires d'aspects, validation"],
             ["5. Décision", "Quel positionnement, quel suivi ?", "Dashboard Shiny, énoncé de positionnement"]],
            kicker="Plan du projet", col_widths=[2.3, 4.6, 5.2], size=15, source="Plan d'équipe")

# 6 données : chiffres
stat_slide(prs, nxt(), "Les données : 13 compagnies crawlées, " + nb(len(eco)) + " avis Economy exploitables",
           [("13", "compagnies : Wizz Air, 6 low-cost concurrentes, 6 compagnies réseau"),
            (nb(len(rev)), "avis propres après nettoyage ; " + nb(len(eco)) + " en classe Economy"),
            (nb(int(wz.n)), "avis Wizz Air post-Covid (" + nb((eco.airline == "Wizz Air").sum()) + " au total)"),
            ("2009-2023", "période couverte ; " + nb(len(post)) + " avis Economy depuis juillet 2021")],
           kicker="Données", source="Crawl du site réplique ; scripts R/01_crawl.R et R/02_clean.R",
           notes="Eurowings absente du réplique : remplacée par Volotea (low-cost), comme le permet le brief. Volotea a 97 avis post-Covid.")

# 7 table volumes
tab = (counts[counts.airline != "Total"] if "airline" in counts.columns else counts)
cols = [c for c in tab.columns]
vol = (eco.groupby(["airline", "group", "period"]).size().unstack(fill_value=0).reset_index())
vol["note_post"] = vol.airline.map(sat[sat.period == "post_covid"].set_index("airline").mean_rating)
vol = vol.sort_values(["group", "post_covid"], ascending=[True, False])
glab = {"focal": "Wizz Air", "low_cost": "Low-cost", "network": "Réseau"}
rows = [[a, glab[g], nb(pre), nb(po), fr(nt, 1)] for a, g, pre, po, nt in zip(vol.airline, vol.group, vol.pre_covid, vol.post_covid, vol.note_post)]
table_slide(prs, nxt(), "Les effectifs post-Covid sont corrects pour Wizz Air, faibles pour Jet2 et Norwegian",
            ["Compagnie", "Groupe", "Avis avant mi-2021", "Avis depuis mi-2021", "Note post-Covid"], rows,
            kicker="Données", col_widths=[3.4, 2.0, 2.4, 2.4, 1.9], size=13, source=SRC + " Jet2 (22) et Norwegian (23) : prudence.")

# 8 distribution
image_slide(prs, nxt(), f"Les notes sont polarisées : {pc((post.overall_rating <= 2).mean())} des avis post-Covid donnent 1 ou 2 sur 10", PF + "01_distribution_notes_postcovid.png",
            takeaway=["Avis en ligne : on écrit surtout quand on est très content ou très en colère.",
                      f"Wizz Air : {pc(w.overall_rating.eq(1).mean())} des avis post-Covid sont des 1 sur 10.",
                      "Nous définissons : satisfait = 7 ou plus, insatisfait = 4 ou moins."],
            kicker="Données", source=SRC)

# 9 qualité des données
miss = eco.groupby("group")[[c for c in eco.columns if c.startswith("sub_")]].apply(lambda x: x.isna().mean())
rows = []
for c, lab in [("sub_seat_comfort", "Confort du siège"), ("sub_cabin_staff_service", "Personnel de cabine"), ("sub_ground_service", "Service au sol"),
               ("sub_value_for_money", "Rapport qualité-prix"), ("sub_food_and_beverages", "Repas et boissons"), ("sub_inflight_entertainment", "Divertissement"),
               ("sub_wifi_and_connectivity", "Wi-Fi")]:
    rows.append([lab, pc(miss.loc["focal", c]), pc(miss.loc["low_cost", c]), pc(miss.loc["network", c])])
table_slide(prs, nxt(), "Les low-cost ne notent pas divertissement et Wi-Fi : nous bâtissons la carte sur quatre sous-notes",
            ["Sous-note", "Manquante, Wizz Air", "Manquante, low-cost", "Manquante, réseau"], rows,
            kicker="Données", col_widths=[4.0, 2.7, 2.7, 2.7], size=14, source="Avis Economy, toutes périodes. Les quatre premières sous-notes servent à la carte (docs/ASSUMPTIONS.md).")

# 10 méthodes
table_slide(prs, nxt(), "Les méthodes : du cours, avec une couche IA pour tester les résultats",
            ["Question", "Méthode du cours", "Ajout"],
            [["Où est Wizz Air ?", "ACP relative sur les sous-notes (S5, TP 5)", "Projection post-Covid dans l'espace pré-Covid"],
             ["Que disent les avis ?", "Topic model (S7, TP 7)", "STM avec note, groupe et période comme covariables ; contrôle LDA"],
             ["Quels moteurs ?", "Régression log-log du cours (S3) : ici note ~ topics", "Comparaison à la régression sur les sous-notes (importance LMG, forêt aléatoire)"],
             ["Texte et note concordent ?", "Sentiment, dictionnaires, Naive Bayes (S7)", "RoBERTa de Hugging Face (S9), validé contre la note"],
             ["Suivi mensuel", "Dashboard Shiny (S6)", "Simulation « et si » sur les moteurs"]],
            kicker="Méthodes", col_widths=[2.8, 4.4, 4.9], size=14, source="Slides S3, S5, S7, S9 ; scripts R/03 à R/07 et python/05")

# 11 STM
image_slide(prs, nxt(), "Le topic model retient K = 10 : meilleur compromis entre cohérence et ajustement", TF + "fig01_searchK_diagnostics.png",
            takeaway=["Corpus : " + nb(13045) + " avis des 12 concurrentes, avant et après Covid ; Wizz Air est projetée sur le modèle sans l'avoir influencé.",
                      "K = 10 : cohérence proche de K = 9 avec une meilleure vraisemblance hors échantillon.",
                      "8 topics sur 10 sont stables sur les contrôles ; T3 et T6 sont à lire avec prudence."],
            kicker="Méthodes", source="stm::searchK, K de 6 à 16 ; outputs/topics/METHOD.md")

# 12 IA
rows = [["RoBERTa (Hugging Face)", fr(val.loc['transformer_roberta','accuracy'], 2), fr(val.loc['transformer_roberta','kappa'], 2), fr(val.loc['transformer_roberta','spearman_with_rating'], 2), "Aucun entraînement sur nos données"],
        ["VADER (dictionnaire)", fr(val.loc['lexicon_vader','accuracy'], 2), fr(val.loc['lexicon_vader','kappa'], 2), fr(val.loc['lexicon_vader','spearman_with_rating'], 2), "Rapide, ignore le contexte"],
        ["TF-IDF + régression logistique", fr(val.loc['tfidf_logreg_cv5','accuracy'], 2), fr(val.loc['tfidf_logreg_cv5','kappa'], 2), fr(val.loc['tfidf_logreg_cv5','spearman_with_rating'], 2), "Entraîné sur la note : plafond, pas comparaison à armes égales"]]
table_slide(prs, nxt(), "Le sentiment par RoBERTa s'accorde bien à la note, sans entraînement sur nos données",
            ["Méthode", "Exactitude", "Kappa", "Spearman", "Commentaire"], rows,
            kicker="Méthodes", col_widths=[3.4, 1.6, 1.3, 1.5, 4.3], size=14,
            source="3 849 avis Economy (1 849 post-Covid et 2 000 pré-Covid tirés au hasard). Validation contre la note (proxy) : pas de codage manuel.")

# 13 résultat satisfaction
image_slide(prs, nxt(), "Wizz Air a 9 % d'avis satisfaits après le Covid : 11e sur 13, proche de Vueling", PF + "02_parts_satisfaits_insatisfaits_postcovid.png",
            takeaway=[f"Wizz Air : {fr(wz.mean_rating,1)}/10, {pc(wz.share_satisfied)} satisfaits, {pc(wz.share_dissatisfied)} insatisfaits.",
                      f"Low-cost : {pc(g_lc.share_satisfied)} satisfaits ; réseau : {pc(g_nw.share_satisfied)}.",
                      "Tout le marché est sévère : le problème n'est pas propre à Wizz Air.",
                      "Jet2 et Norwegian ont moins de 25 avis."],
            kicker="Résultats", source=SRC,
            notes="Insister : tout le marché est sévère. La compagnie la mieux notée, Volotea, a 61 % de satisfaits.")

# 14 carte
image_slide(prs, nxt(), "Sur la carte, Wizz Air est collée à Vueling : le marché se lit surtout sur un seul axe", PF + "04_carte_acp_relative_postcovid.png",
            takeaway=["Axe 1 : 96 % de la variance. Les quatre sous-notes évoluent ensemble, la carte mesure surtout un niveau global.",
                      "Voisines de Wizz Air : Vueling (distance 0,35), Austrian (1,00), Turkish (1,16).",
                      "L'axe 2 est peu interprétable : ne pas en tirer de « position libre » mesurée."],
            kicker="Résultats", source=SRC + " ACP relative sur écarts à la moyenne du marché.",
            notes="Limite à dire clairement : la carte est quasi unidimensionnelle. C'est un résultat honnête et non un défaut caché.")

# 16 drivers
image_slide(prs, nxt(), "Équipage et assistance font monter la note ; annulations, service au sol et retards la font baisser", TF + "fig06_topic_drivers.png",
            takeaway=["Effet associé : +10 points de part d'un topic correspondent à l'écart de note indiqué (régression sur les 13 045 avis des concurrentes).",
                      "Associations, pas causes : les avis sont auto-sélectionnés.",
                      "Les topics les plus négatifs : service au sol, annulations et remboursements, retards, bagages perdus."],
            kicker="Résultats", source="STM K = 10 ; régression note ~ topics (codage par déviation) ; outputs/topics/")

# 18 importance-performance
image_slide(prs, nxt(), "Priorité : annulations, remboursements et service client ont le plus grand écart défavorable (+9 points)", P(FIG, "importance_performance.png"),
            takeaway=["Horizontal : importance du topic. Vertical : écart de part avec les concurrentes.",
                      "En haut : sujets négatifs plus présents chez Wizz Air (T10, T9, T7). À droite : équipage (T2) et assistance (T5), moins présents.",
                      "Annulations et remboursements : 14,6 % du contenu avant le Covid, 31,1 % après.",
                      "L'équipage (T2) est 3,7 points moins présent : −0,33 point de note attendu (T10 : −0,27). Petits effectifs par topic."],
            kicker="Résultats", source="outputs/topics/importance_performance.csv")

# 20 IA aspects
image_slide(prs, nxt(), "Annulations, retards et remboursements sont cités bien plus souvent dans les avis Wizz Air", AF + "aspects_mentions.png",
            takeaway=[f"Annulations et retards cités dans {pc(a_cancel.share_mentions)} des avis Wizz Air (low-cost : {pc(aspect('annulations et retards','low_cost').share_mentions)}).",
                      f"Remboursements et réclamations : {pc(a_refund.share_mentions)}, note moyenne {fr(a_refund.mean_rating_when_mentioned,1)} quand cités.",
                      f"Bagages et frais : {pc(aspect('bagages et frais','Wizz Air').share_mentions)} contre {pc(aspect('bagages et frais','low_cost').share_mentions)} chez les low-cost : moins de bagages perdus, mais plus de plaintes sur les frais.",
                      "Dictionnaires listés en annexe : une mention ne dit pas si l'aspect est loué ou critiqué."],
            kicker="Résultats", source="outputs/ai/aspect_keywords.csv, avis post-Covid")

# 20b causes citées : propres à la compagnie ou sectorielles
cm = pd.read_csv("outputs/topics/cause_mentions_post_covid.csv")
lab_cause = {"propre_remboursement_compensation": "Remboursement ou compensation (propre à la compagnie)",
             "propre_annulation_compagnie": "Annulation par la compagnie (propre)",
             "propre_frais_bagages": "Frais de bagages (propre)",
             "propre_technique_avion": "Problème technique (propre)",
             "propre_service_client_injoignable": "Service client injoignable (propre)",
             "sectoriel_aeroport_securite_files": "Aéroport : sécurité et files d'attente (sectoriel)",
             "sectoriel_meteo": "Météo (sectoriel)",
             "sectoriel_greve_controle_aerien": "Grève ou contrôle aérien (sectoriel)"}
piv = cm.pivot(index="cause", columns="group", values="share_mentioning")
rows = [[lab_cause[c], pc(piv.loc[c, "focal"], 1), pc(piv.loc[c, "low_cost"], 1), pc(piv.loc[c, "network"], 1)] for c in lab_cause]
table_slide(prs, nxt(), "Les causes citées par les passagers Wizz Air sont surtout propres à la compagnie, rarement sectorielles",
            ["Cause citée dans le texte (post-Covid)", "Wizz Air", "Low-cost", "Réseau"], rows,
            kicker="Résultats", col_widths=[6.6, 1.8, 1.8, 1.9], size=14,
            source="Recherche d'expressions dans le texte brut (cause_mentions_post_covid.csv) ; ignore négation et contexte : ordre de grandeur.",
            notes="Réponse à la question guide : les moteurs que Wizz Air contrôle (annulations, remboursements, frais) dominent ; grèves, météo et aéroports sont rarement cités.")

# 20c réponses aux questions guides
bullets_slide(prs, nxt(), "Réponses aux cinq questions guides du brief", [
    "Plus que « pas cher » ? Pas encore : les avis ne contiennent pas de force communicable évidente ; la promesse (tenir sa parole) doit d'abord être construite",
    "Moteurs contrôlés ou sectoriels ? Surtout contrôlés : annulations, remboursements, frais ; grèves et météo sont citées dans 1 % des avis Wizz Air",
    "Critères différents entre low-cost et réseau ? Peu sur les sous-notes ; dans le texte les low-cost parlent plus de frais, les réseau de repas et de bagages perdus",
    "Texte et notes ? Ils concordent sur le service humain et la valeur ; le texte voit en plus annulations, retards, bagages, frais (aucune sous-note)",
    "Trois chiffres pour le CMO : note moyenne, part d'insatisfaits, part du texte consacrée aux annulations, remboursements et service client"],
    kicker="Recommandation", size=18, source="outputs/topics/READING.md, outputs/ai/READING.md",
    notes="Les trois chiffres du CMO : le dashboard affiche les deux premiers ; le troisième se lit dans l'onglet Topics et moteurs.")

# 21 positionnement
statement_slide(prs, nxt(), "Positionnement recommandé : le low-cost qui tient sa parole",
    "Pour les voyageurs loisirs sensibles au prix, Wizz Air est le low-cost qui garde ses tarifs bas, affiche des règles claires et vous aide vite quand un vol change.",
    [f"Cible : voyageurs loisirs ({pc((ttypes.n.sum()-ttypes[ttypes.traveller_type=='Business'].n.sum())/ttypes.n.sum())} des avis Wizz Air où le type est renseigné : couples, solos, familles)",
     "Cadre de référence : les low-cost européens (Ryanair, easyJet, Vueling), pas les compagnies réseau",
     "Point de différence : fiabilité de la parole donnée (annulations, remboursements, assistance), à construire",
     "Parité : prix bas et réseau. Raisons de croire : engagements mesurables (délai de remboursement, rebooking) ; aucun n'existe encore dans les avis"],
    kicker="Recommandation", source="Synthèse des analyses ; types de voyageurs : outputs/recommendation/",
    notes="C'est une proposition à valider : les avis ne contiennent pas de force communicable évidente. La promesse n'est crédible qu'après réparation.")

# 22 priorités
bullets_slide(prs, nxt(), "Trois réparations avant toute promesse de marque", [
    "1. Annulations, remboursements et service client : le sujet le plus important, " + f"{pc(t10.wizz_share)} du contenu des avis, note moyenne {fr(a_refund.mean_rating_when_mentioned,1)} quand les remboursements sont cités",
    "2. Retards et attente : " + f"{pc(t7.wizz_share)} du contenu ; communication proactive et assistance sur place",
    "3. Frais de bagages et d'embarquement : " + f"{pc(t9.wizz_share)} du contenu ; règles lisibles avant l'achat",
    "Forces à communiquer maintenant : peu de plaintes sur les bagages perdus " + f"({pc(t8.wizz_share)} contre {pc(t8.competitor_share)}) et un équipage apprécié quand le vol se passe bien (note de 8,3 sur 10 pour les 17 avis où ce thème domine : petit effectif)",
    "Faiblesses de concurrentes à attaquer : aucune ne ressort nettement ; Vueling (93 % d'insatisfaits) est au niveau de Wizz Air, Ryanair (76 %) et easyJet (79 %) restent très critiquées ; le détail par route n'est pas fiable (une seule route a 5 avis)"],
    kicker="Recommandation", size=18, source="outputs/topics/, outputs/recommendation/. Ordres de grandeur, pas décomposition causale.")

# 23 limites
bullets_slide(prs, nxt(), "Limites : des associations dans des avis auto-sélectionnés ; à valider avec des données internes", [
    "Avis auto-sélectionnés : " + f"{pc(w.overall_rating.eq(1).mean())}" + " des avis Wizz Air post-Covid sont des 1 sur 10 ; le site réplique s'arrête en mars 2023",
    "Petits effectifs : Jet2 (22), Norwegian (23), Vueling (61) ; peu de routes avec assez d'avis",
    "Notes manquantes chez les low-cost (divertissement, Wi-Fi) : la carte repose sur quatre sous-notes",
    "Topic model appris sur les concurrentes : un sujet propre à Wizz Air peut être absorbé ; T3 et T6 instables",
    "IA : modèle entraîné sur des tweets ; validation contre la note et non contre un codage manuel ; ironie mal captée",
    "Validation possible : données d'annulations et de réclamations de Wizz Air, enquête client, test A/B de messages"],
    kicker="Recommandation", size=18, source="outputs/topics/METHOD.md, outputs/ai/METHOD.md")

# 24 dashboard
dash_imgs = [P("outputs/dashboard", f) for f in ["dashboard_marche.jpg", "dashboard_topics.jpg"] if os.path.exists(P("outputs/dashboard", f))]
if dash_imgs:
    image_slide(prs, nxt(), "Le dashboard suit 3 chiffres chaque mois et permet de simuler des améliorations", dash_imgs[0],
                takeaway=["Note moyenne, part d'insatisfaits, écart avec les low-cost : les 3 chiffres du CMO.",
                          "Six onglets : marché, positionnement, topics et moteurs, face-à-face, simulation, notes.",
                          "Rafraîchissable : relancer le crawl et le nettoyage, puis recharger les données."],
                kicker="Recommandation", source="app/ (Shiny) ; lancement : shiny::runApp('app')")
else:
    bullets_slide(prs, nxt(), "Le dashboard suit 3 chiffres chaque mois et permet de simuler des améliorations", [
        "Note moyenne, part d'insatisfaits, écart avec les low-cost : les 3 chiffres à suivre",
        "Six onglets : marché, positionnement, topics et moteurs, face-à-face, simulation, notes pour l'utilisateur",
        "Rafraîchissable : relancer le crawl et le nettoyage, puis recharger les données"], kicker="Recommandation", source="app/ (Shiny)")

# ---------------- annexe
def annex_block_0():
    global n
    image_slide(prs, nxt(), "Tout le marché a perdu des points : Wizz Air perd 1,6 point, Lufthansa 3,2", P(FIG, "evolution_pre_post.png"),
                takeaway=[f"Wizz Air : {fr(wz_pre.mean_rating,1)} avant, {fr(wz.mean_rating,1)} après.",
                          "Elle était déjà la 2e plus basse avant le Covid (après Vueling).",
                          "Seule Volotea progresse (petit effectif avant : 152 avis).",
                          "Lecture : changement de niveau après 2021, pas seulement une crise propre à Wizz Air."],
                kicker="Annexe", source=SRC + " Avant : avant juillet 2021.")


def annex_block_1():
    global n
    image_slide(prs, nxt(), "Les avis Wizz Air parlent plus d'annulations, de frais de bagages et de retards que ceux des concurrentes", P(FIG, "ecarts_topics_wizz.png"),
                takeaway=[f"Annulations, remboursements, service client : {pc(t10.wizz_share)} du contenu des avis Wizz Air contre {pc(t10.competitor_share)}.",
                          f"Retards : {pc(t7.wizz_share)} contre {pc(t7.competitor_share)}. Frais : {pc(t9.wizz_share)} contre {pc(t9.competitor_share)}. Bagages perdus : {pc(t8.wizz_share)} contre {pc(t8.competitor_share)}.",
                          "Annulations et remboursements : 14,6 % avant le Covid, 31,1 % après.",
                          "En miroir, l'équipage (T2) est 3,7 points moins présent : −0,33 point de note attendu (T10 : −0,27)."],
                kicker="Annexe", source="Parts moyennes de topics par avis, post-Covid (244 avis Wizz Air, 1 605 avis concurrents). Part de contenu, pas taux d'incidents.")


def annex_block_2():
    global n
    nc = cov[cov.iloc[:, -1].astype(str).str.upper() == "TRUE"].label.tolist()
    bullets_slide(prs, nxt(), "Le texte apporte ce que les sous-notes ne voient pas : annulations, retards, bagages, frais", [
        f"Les 4 sous-notes expliquent {pc(r2['sous_notes_seules'])} de la variance de la note ; les topics seuls {pc(r2['topics_seuls'])} ; les deux ensemble {pc(r2['sous_notes_plus_topics'])}",
        "Les sous-notes dominantes sont rapport qualité-prix (34 % de l'importance relative) et service au sol (27 %)",
        f"{len(nc)} sujets importants n'ont aucune sous-note : " + "; ".join(x.lower() for x in nc),
        "Lecture : une enquête de satisfaction à 4 questions passerait à côté des annulations, des retards et des frais"],
        kicker="Annexe", size=19, source="outputs/topics/r2_text_vs_subratings.csv et topic_coverage.csv")


section_slide(prs, nxt(), "Annexe", "Détails méthodologiques et résultats complémentaires")
annex_block_0()
annex_block_1()
annex_block_2()
A = []
def app(fn): A.append(fn)
if len(dash_imgs) > 1:
    image_slide(prs, nxt(), "Annexe : le dashboard, onglet topics et moteurs", dash_imgs[1], kicker="Annexe", source="app/ (Shiny), données réelles")
image_slide(prs, nxt(), "Annexe : heatmap des sous-notes, post-Covid", PF + "03_heatmap_sous_notes_postcovid.png", kicker="Annexe", source=SRC)
image_slide(prs, nxt(), "Annexe : carte sur moyennes simples (valeur et service)", PF + "05_carte_moyennes_postcovid.png", kicker="Annexe", source=SRC)
image_slide(prs, nxt(), "Annexe : déplacement pré/post-Covid dans un même espace", PF + "06_carte_pre_post_fleches.png", kicker="Annexe", source=SRC)
image_slide(prs, nxt(), "Annexe : sous-notes de Wizz Air et des deux groupes", P(FIG, "sous_notes_wizz_vs_groupes.png"), kicker="Annexe", source=SRC)
image_slide(prs, nxt(), "Annexe : termes les plus probables de chaque topic", TF + "fig02_top_terms.png", kicker="Annexe", source="STM K = 10 ; racines après stemming")
image_slide(prs, nxt(), "Annexe : parts de topics par compagnie, post-Covid", TF + "fig03_topic_shares_airline_post.png", kicker="Annexe", source="outputs/topics/topic_shares.csv")
image_slide(prs, nxt(), "Annexe : importance des sous-notes (régression, LMG, forêt aléatoire)", TF + "fig08_subrating_drivers_lmg.png", kicker="Annexe", source="outputs/topics/subrating_drivers.csv")
rows = [[r.label, "oui" if r.stable else "non", fr(r.cor_lda, 2), fr(r.half_sample_cor, 2)] for r in rob.itertuples()]
table_slide(prs, nxt(), "Annexe : robustesse des topics (LDA et demi-échantillon)", ["Topic", "Stable", "Corrélation LDA", "Corrélation demi-échantillon"], rows,
            kicker="Annexe", col_widths=[6.3, 1.4, 2.2, 2.2], size=12, source="outputs/topics/robustness_lda_halfsample.csv. Stable : les deux corrélations dépassent 0,5.")
image_slide(prs, nxt(), "Annexe : sentiment RoBERTa par compagnie", AF + "sentiment_par_compagnie.png", kicker="Annexe", source="outputs/ai/sentiment_transformer.csv")
image_slide(prs, nxt(), "Annexe : concordance entre la note et le sentiment du texte", AF + "confusion_note_sentiment.png", kicker="Annexe", source="Validation contre la note (proxy)")
d_n = len(div); d_hi = int((div.overall_rating >= 8).sum()) if "overall_rating" in div.columns else None
bullets_slide(prs, nxt(), "Annexe : où le texte et la note divergent, et pourquoi", [
    f"{d_n} avis divergent nettement (la classe opposée à la note est majoritaire dans le texte)",
    "Explications récurrentes : incident imputé à l'aéroport, service récupéré après un problème, avis poli au début mais verdict sévère, ironie",
    "Quelques notes hautes avec texte très négatif et non-recommandation suggèrent une erreur de sens de l'échelle à la saisie",
    "Chez Wizz Air post-Covid, le texte confirme la note : désaccord de sens très rare"],
    kicker="Annexe", size=18, source="outputs/ai/divergences.csv, outputs/ai/READING.md")
rows = []
for a in asp_names:
    r = asp[(asp.aspect == a)].iloc[0]
    rows.append([a, r.terms[:110] + ("..." if len(r.terms) > 110 else "")])
table_slide(prs, nxt(), "Annexe : dictionnaires d'aspects utilisés (extraits)", ["Aspect", "Expressions recherchées"], rows,
            kicker="Annexe", col_widths=[3.4, 8.7], size=11, source="outputs/ai/aspect_keywords.csv")

os.makedirs(OUT, exist_ok=True)
path = P(OUT, "Wizz_Air_Marketing_Analytics.pptx")
prs.save(path)
print("OK", path, "slides :", len(prs.slides))
