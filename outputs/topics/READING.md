# Topics et moteurs de satisfaction : lecture des résultats

Tous les chiffres viennent des fichiers de `outputs/topics/` produits par `R/04_topics.R` (méthode : `METHOD.md`). Vocabulaire : « part » = proportion moyenne d'un topic dans les avis d'un groupe ; « coef » = variation de la note globale (1 à 10) associée à +10 points de part du topic. Ce sont des associations observées dans des avis auto-sélectionnés, pas des effets causaux.

Rappel de contexte post-Covid (`key_numbers.csv`) : 244 avis Wizz Air, note moyenne 1,92 ; 1 605 avis concurrents, note moyenne 3,06 (low-cost 3,54) ; 9,0 % d'avis satisfaits (note >= 7) chez Wizz Air contre 19,4 % chez les concurrents ; 193 des 244 avis Wizz Air (79 %) ont la note 1.

## Les 10 topics (K = 10)
| T | Étiquette | Stabilité (LDA / demi-échantillon) |
|---|---|---|
| 1 | Repas et boissons à bord | 0,85 / 0,91 |
| 2 | Vol fluide et équipage aimable | 0,89 / 0,83 |
| 3 | Confort et divertissement long-courrier | **0,21** / 0,63 (instable) |
| 4 | Attribution des sièges et prix | 0,84 / 0,91 |
| 5 | Assistance et attention aux passagers | 0,63 / 0,55 |
| 6 | Personnel au sol, comptoir et documents | 0,63 / **0,12** (instable) |
| 7 | Retards, correspondances et attente | 0,92 / 0,97 |
| 8 | Bagages perdus ou endommagés | 0,71 / 0,91 |
| 9 | Frais de bagages et d'embarquement | 0,51 / 0,91 |
| 10 | Annulations, remboursements et service client | 0,84 / 0,98 |

## Figure par figure
**fig01_searchK_diagnostics.png.** La vraisemblance hors échantillon monte sans coude net de −6,563 (K = 6) à −6,484 (K = 16) et les résidus baissent de 2,80 à 2,45 ; ces deux critères favorisent toujours plus de topics. La cohérence sémantique baisse de −75,2 à −93,6. L'exclusivité est plate entre K = 8 et 12 (9,56 à 9,60). K = 10 garde une cohérence (−84,3) proche de K = 9 (−82,3) avec une meilleure vraisemblance hors échantillon (−6,522 contre −6,533) ; K = 8 fusionne des thèmes distincts (frais et prix des sièges), K = 12 ajoute surtout un petit thème « règles Covid » (`alt_K_terms.csv`).

**fig02_top_terms.png.** Les termes dominants sont nets pour les thèmes opérationnels : delay et hour (T7), luggag, lost, baggag (T8), check, bag, pay, charg (T9), cancel, refund, customer_servic (T10). T3 mêle seat, food, economi, entertain : c'est un thème « produit long-courrier » moins net, ce qui cadre avec sa faible stabilité.

**fig03_topic_shares_airline_post.png.** Le thème annulations et remboursements (T10) est le premier sujet pour toutes les compagnies en post-Covid ; Wizz Air a la part la plus haute (31 %), devant Vueling (30 %), Turkish (29 %), LOT et Norwegian (26 %). Le thème positif T2 ne pèse que 5 % chez Wizz Air contre 24 % chez Volotea, 17 % chez Jet2 et 16 % chez Norwegian. Lufthansa (13 %) et Air France et British Airways (10 %) parlent le plus des repas ; Austrian (16 %) et Air France (15 %) le plus des bagages perdus. Jet2 (22 avis) et Norwegian (23 avis) ont des n trop petits pour être lus seuls.

**fig04_topic_shares_group_post.png.** Wizz Air (244 avis) contre low-cost (533) et réseau (1 072) : T10 31,1 % contre 20,1 % et 23,2 % ; T7 retards 16,2 % contre 12,8 % et 13,2 % ; T9 frais 12,5 % contre 13,2 % et 5,2 % ; T2 vol fluide 5,3 % contre 12,5 % et 7,3 %. Les compagnies réseau se distinguent par les repas (9,1 % contre 3,2 % chez les low-cost) et les bagages perdus (10,0 % contre 5,5 %).

**fig05_topic_shares_satisfaction_post.png.** Concurrents post-Covid, 312 avis satisfaits et 1 226 insatisfaits. Satisfaits : T2 32,7 % (contre 2,8 % chez les insatisfaits), T5 14,6 % (4,8 %), T3 10,2 % (3,6 %). Insatisfaits : T10 27,1 % (contre 5,9 %), T6 14,8 % (4,9 %), T7 14,7 % (7,3 %), T8 10,3 % (2,6 %). T4 sièges et prix a la même part dans les deux groupes (7,5 % et 7,6 %) : il est présent partout et discrimine peu.

**fig06_topic_drivers.png.** Régression sur 13 045 avis concurrents, R² = 0,66. Associés à une meilleure note : T2 +0,88 (IC 95 % environ ±0,02), T5 +0,66, T3 +0,29. Associés à une moins bonne note : T6 −0,37, T7 −0,30, T10 −0,30, T8 −0,29, T4 −0,24, T9 −0,22, T1 −0,11. Tous ont p < 1e-12. Les coefficients sont stables en post-Covid seul (1 605 avis, R² 0,67 ; par exemple T10 −0,28, T7 −0,30, T2 +1,01) et avec Wizz Air incluse (`topic_drivers_sensitivity.csv`). Avec les theta « circulaires » (a priori dépendant de la note), le R² monte à 0,77 pour des coefficients proches : l'écart de R² mesure ce que la note injecte via l'a priori, d'où le choix des theta à a priori moyen.

**fig07_importance_performance_wizz.png.** En haut à gauche, les thèmes négatifs plus fréquents chez Wizz Air : T10 (+9,0 points, p = 9e-7), T9 (+4,6 points, p = 4e-5), T7 (+3,1 points, p = 0,007) ; T4 (+0,7 point) n'est pas significatif (p = 0,30). En bas à droite, le thème positif le plus important, T2, est 3,7 points moins présent chez Wizz Air (p = 1e-5). T6 (−0,7 point, p = 0,47) et T5 (−0,6 point, p = 0,29) ne diffèrent pas.

**fig08_subrating_drivers_lmg.png.** Note ~ 4 sous-notes, R² 0,87 (low-cost, 4 199 avis) et 0,85 (réseau, 4 884 avis). Part du R² (LMG), low-cost puis réseau : rapport qualité-prix 32 % et 35 %, service au sol 28 % et 26 %, équipage 21 % et 20 %, confort du siège 18 % et 19 %. La forêt aléatoire donne le même ordre pour l'ensemble des concurrents (qualité-prix 31 %, équipage 26 %, sol 26 %, siège 17 %).

## Mini-lecture : les 3 plus grands écarts défavorables à Wizz Air (post-Covid)
1. **Annulations, remboursements et service client (T10)** : 31,1 % du texte Wizz Air contre 22,1 % chez les concurrents (+9,0 points) et 20,1 % chez les low-cost (+11,1). C'est le topic dominant de 100 des 244 avis Wizz Air, dont la note moyenne est 1,13. Sa part chez Wizz Air a doublé par rapport au pré-Covid (14,6 %). Les expressions « refund / compensation / voucher » apparaissent dans 34,8 % des avis Wizz Air contre 19,7 % chez les low-cost et 21,0 % chez les réseau (`cause_mentions_post_covid.csv`).
2. **Frais de bagages et d'embarquement (T9)** : 12,5 % contre 7,8 % (+4,6 points), mais au niveau des autres low-cost (13,2 %) : c'est un écart de modèle économique plus que propre à Wizz Air. Sa part chez Wizz Air a baissé depuis le pré-Covid (21,8 %). 38 avis dominés par ce thème, note moyenne 1,32.
3. **Retards, correspondances et attente (T7)** : 16,2 % contre 13,1 % (+3,1 points) et 12,8 % chez les low-cost (+3,4). 44 avis dominés, note moyenne 1,32.
En miroir, le manque de contenu positif (T2, −3,7 points, et −7,2 points face aux low-cost) est l'écart qui « coûte » le plus dans la décomposition indicative gap × coef (−0,33 point de note, contre −0,27 pour T10, −0,10 pour T9 et −0,09 pour T7). Au total, le mélange de thèmes « explique » environ −0,73 point des −1,13 point d'écart de note moyenne entre Wizz Air et les concurrents (ordre de grandeur, pas décomposition causale).

## Réponses aux questions guides
**Moteurs contrôlés par Wizz Air contre moteurs sectoriels.** Les thèmes sur lesquels Wizz Air est en retrait sont surtout opérationnels et propres à la compagnie : gestion des annulations et des remboursements (T10), frais annexes (T9), retards (T7). Les causes sectorielles sont rarement citées dans le texte post-Covid de Wizz Air : grève ou contrôle aérien 1,2 % des avis (3 avis), météo 1,2 %, files de sécurité ou congestion d'aéroport 2,1 % ; contre annulation 26,2 % (low-cost 12,8 %, réseau 18,4 %), remboursement ou compensation 34,8 %, frais 20,1 %, problème technique 2,9 %. Le thème des retards mélange sans doute causes propres et sectorielles (l'avis cite rarement la cause) ; la recherche par expressions est grossière, mais rien n'indique que les plaintes Wizz Air soient d'abord attribuées aux grèves ou aux aéroports. La part de T7 chez Wizz Air (16,2 %) est d'ailleurs proche de celle d'easyJet et de Jet2 (16 %), ce qui suggère une composante commune aux low-cost européennes en 2021-2022.

**Les low-cost sont-ils jugés sur d'autres critères que les compagnies réseau ?** Sur les sous-notes, peu : l'ordre et les parts LMG sont presque identiques (qualité-prix 32 % contre 35 %, service au sol 28 % contre 26 %). Dans le texte, oui pour certains thèmes (`topic_drivers_low_cost_vs_network.csv`) : l'attribution des sièges et le prix pèsent moins chez les low-cost (−0,13 contre −0,37, p = 3e-14), le personnel au sol et le comptoir pèsent plus (−0,45 contre −0,29, p = 4e-12), l'assistance aux passagers est plus valorisée (+0,72 contre +0,50, p = 1e-6) et parler des repas est plus négatif (−0,23 contre −0,07, p = 6e-5). Annulations et remboursements (−0,28 contre −0,29, p = 0,75), bagages perdus et frais ne diffèrent pas : ce sont des critères communs. Les sujets abordés diffèrent davantage que leur poids : les passagers low-cost parlent de frais (13,2 % contre 5,2 %), les passagers réseau de repas et de bagages perdus.

**Où texte et sous-notes concordent ou divergent.** Concordance : les deux lectures placent le service humain (équipage, sol) et la valeur perçue en tête, et les sous-notes expliquent mieux la note que le texte (R² 0,86 contre 0,67 sur les 9 083 mêmes avis, 0,88 ensemble, `r2_text_vs_subratings.csv`). Divergence : chaque topic garde 23 % à 45 % de son effet après contrôle des sous-notes et reste significatif (p < 1e-7, `topic_coverage.csv`). Cinq thèmes importants ne correspondent à aucune sous-note : annulations et remboursements (corrélation maximale avec une sous-note 0,40, avec qualité-prix), retards (0,34), bagages perdus (0,25), frais (0,20) et attribution des sièges et prix (0,16). Ces thèmes représentent 72 % du texte Wizz Air post-Covid (31,1 + 16,2 + 12,5 + 8,3 + 4,1). Leur effet passe en partie dans la sous-note « service au sol », qui sert de réceptacle aux perturbations (corrélation −0,33 avec T7 et −0,34 avec T10), alors qu'une annulation gérée à distance n'est pas un service au sol. Autre divergence : parler des repas est associé à une note plus basse (−0,11) alors que la sous-note repas est un moteur positif (LMG 15 % dans la variante avec repas) : on écrit sur les repas surtout pour s'en plaindre. Une sous-note « gestion des perturbations et remboursements » manque donc pour suivre le premier sujet de plainte du marché.

## Limites et incertitudes
- Associations seulement ; avis auto-sélectionnés et très bimodaux.
- Le modèle est appris sur les concurrents et appliqué à Wizz Air : un thème propre à Wizz Air serait réparti dans les thèmes existants. La projection est peu sensible à l'a priori (écarts modifiés de moins de 1,5 point).
- T3 et T6 sont instables (corrélation 0,21 avec la LDA pour T3, 0,12 sur le demi-échantillon pour T6) : à ne pas utiliser seuls pour une décision.
- Petits n : Jet2 (22) et Norwegian (23) en post-Covid ; notes moyennes par topic dominant chez Wizz Air sur 0 à 100 avis (T3 aucun, T8 2, T1 3).
- La recherche de causes par expressions ignore la négation et le contexte ; elle ordonne les causes, elle ne les mesure pas.
