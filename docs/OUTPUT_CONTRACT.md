# Contrat des fichiers d'échange (analyses -> dashboard et slides)

Le dashboard ne recalcule PAS les modèles : il lit ces fichiers. Il peut recalculer à la volée les agrégats simples (moyennes, parts, ACP) à partir de data/clean/reviews.csv. Tous les CSV : UTF-8, virgule, NA.

## data/clean/reviews.csv (produit par R/02_clean.R)
Colonnes : review_id, airline, group (focal|low_cost|network), cabin, review_date (date), date_source (date_flown|published), period (pre_covid|post_covid), title, text, overall_rating (1 à 10), puis les sous-notes `sub_*` (1 à 5, NA si non donnée ; **découvrir ces colonnes dynamiquement par le préfixe `sub_`**), route, aircraft, traveller_type, recommended (logique), verified (logique).
Satisfait = overall_rating >= 7 ; insatisfait = overall_rating <= 4 ; neutre sinon (à ajuster dans docs/ASSUMPTIONS.md si la distribution l'exige).

## outputs/positioning/ (agent positionnement)
- `pca_scores.csv` : airline, group, period (all|pre_covid|post_covid), method (pca_relative|means), x, y.
- `pca_loadings.csv` : variable, period, method, pc1, pc2.
- `subrating_means.csv` : airline, group, period, subrating, mean, n.

## outputs/topics/ (agent topics)
- `topic_labels.csv` : topic (entier), label (texte court), top_terms (texte, termes séparés par des virgules).
- `doc_topics.csv` : review_id, airline, group, period, overall_rating, topic_1 ... topic_K (proportions, somme 1), is_focal (logique). Contient aussi les avis Wizz Air (proportions prédites).
- `topic_drivers.csv` : topic, label, coef (effet sur la note), se, p_value, importance (valeur absolue normalisée 0-1).
- `importance_performance.csv` : topic, label, importance, wizz_share, competitor_share, gap (wizz_share moins competitor_share), wizz_mean_rating_when_topic (note moyenne des avis Wizz où le topic domine).
- `topic_examples.csv` : topic, review_id, airline, overall_rating, excerpt (200 caractères).

## outputs/ai/ (agent IA, optionnel)
- `sentiment_transformer.csv` : review_id, label, score. `aspects_llm.csv` : review_id, aspect, polarity. `validation.csv` : method, n, accuracy, kappa.

## outputs/clean/
- `counts.csv`, `missing.csv` (produits par 02_clean.R).
