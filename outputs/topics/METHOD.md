# Topic model et moteurs de satisfaction : méthode

Script : `R/04_topics.R` (lancer `Rscript R/04_topics.R` depuis la racine ; `set.seed(42)` ; chemins relatifs ; environ 16 minutes de bout en bout sur un Mac 8 cœurs, dont 13 pour `searchK`). Variable optionnelle `TOPICS_USE_CACHE=1` pour réutiliser `outputs/topics/cache/searchK.rds`. Versions des paquets : `sessionInfo.txt`.

## 1. Corpus
- Avis `cabin == "Economy"` avec note globale, texte et période connus : 14 223 avis, dont 13 045 des 12 concurrents (entraînement) et 1 178 de Wizz Air (projetés sur le modèle, jamais utilisés pour l'estimer).
- Le modèle est entraîné sur les concurrents pré et post-Covid (docs/ASSUMPTIONS.md : le post-Covid seul ne compte que 1 605 avis concurrents). La période est une covariable ; les résultats sont lus surtout en post-Covid.
- Texte analysé : titre + corps. Les titres génériques « X customer review » (environ 4 300 avis anciens) sont retirés, car ils ne contiennent que le nom de la compagnie. Les préfixes « Trip Verified | », « Not Verified | » et « ✅ Verified Review | » sont retirés du corps.

## 2. Prétraitement (quanteda + SnowballC)
| Étape | Choix | Raison |
|---|---|---|
| Tokenisation | minuscules, sans ponctuation, chiffres, symboles ni URL ; tirets coupés (« check-in » donne check, in) | les chiffres (heures, prix, numéros de vol) fragmentent le vocabulaire sans porter de thème |
| Mots vides | liste anglaise de quanteda | standard |
| Compagnies et marques | Wizz, Ryanair, easyJet, Lufthansa, BA, KLM, alliances, etc. (68 formes) | sinon les topics se forment par compagnie et non par sujet ; le brief le demande |
| Lieux | tous les mots des routes standardisées présents au moins 3 fois (environ 600 villes et codes IATA), moins une liste blanche de mots anglais courants (nice, new, return, split, man...), plus pays et nationalités | même raison : éviter des topics « Istanbul » ou « Londres » |
| Mots de remplissage | flight, airline, fly, review, get, one, time, day, told, asked, via, etc. ; quelques mots outils espagnols et allemands présents dans de rares avis | présents dans presque tous les avis, ils dominent les topics sans les distinguer |
| Mots de moins de 3 lettres | retirés | essentiellement des abréviations ambiguës |
| Bigrammes | paires adjacentes (sans enjamber un mot retiré, grâce au padding) présentes dans au moins 50 avis concurrents et d'information mutuelle ponctuelle >= 4 bits : 186 bigrammes (fichier `bigrams_kept.csv`), par exemple customer_service, cabin_crew, leg_room, hand_luggage, priority_boarding, boarding_pass | garder ensemble des expressions dont le sens diffère des mots isolés (customer service n'est pas service) |
| Racinisation | Porter anglais (SnowballC) après la fusion des bigrammes | regrouper delay, delayed, delays ; les figures montrent donc des racines (luggag, servic) |
| Élagage | terme gardé s'il apparaît dans au moins 25 avis et au plus 40 % des avis concurrents | retire le bruit rare et les termes présents partout ; vocabulaire final 2 276 termes |
Aucun avis n'est exclu pour cause de texte trop court (seuil : 3 termes du vocabulaire).

## 3. Modèle principal : STM
- `stm(K, prevalence = ~ s(overall_rating, df = 3) + group + period, init.type = "Spectral", seed = 42)`. La spline à 3 degrés de liberté permet un lien non linéaire note-thème (les notes sont bimodales). group = low_cost ou network ; period = pre_covid ou post_covid.
- **Choix de K** : `searchK` sur K = 6 à 16 (fichier `searchK_results.csv`, figure 1). Lecture :
  - la vraisemblance hors échantillon et les résidus s'améliorent de façon monotone avec K (pas de coude net) ; ils ne départagent pas seuls ;
  - la cohérence sémantique baisse avec K (−75,2 à K = 6 ; −84,3 à K = 10 ; −85,8 à K = 12 ; −93,6 à K = 16) ;
  - l'exclusivité est plate entre 8 et 12 (9,56 à 9,60).
  - K = 10 est le point où l'on garde une cohérence proche de K = 9 (−84,3 contre −82,3) avec une meilleure vraisemblance hors échantillon (−6,522 contre −6,533). Les modèles K = 8 et K = 12 ont été ajustés (`alt_K_terms.csv`) : K = 8 fusionne frais de bagages et prix des sièges, et bagages perdus avec bagage cabine ; K = 12 garde les 10 thèmes (corrélation des distributions de mots 0,88 à 1,00 pour 8 d'entre eux) et ajoute un thème « confort du siège, rangée » et un petit thème « règles Covid (tests, masques) », ce dernier peu exclusif. K = 10 est donc le compromis le plus interprétable ; K = 12 est une variante possible si l'on veut isoler les règles Covid.
- **Étiquetage** : à partir des 10 termes les plus probables, des termes FREX et LIFT (`topic_terms_detail.csv`) et des 3 avis les plus typiques (`topic_examples.csv`). Chaque étiquette est liée à un terme-signature dans le script : si une exécution future sur d'autres données déplace les topics, l'étiquette devient « Topic k (à réétiqueter) » avec un avertissement.

## 4. Proportions de topics utilisées (doc_topics.csv)
- Les proportions de tous les avis (concurrents et Wizz Air) sont estimées par `stm::fitNewDocuments` avec l'a priori de prévalence **« Average »**, à vocabulaire et distributions de mots fixés. Raison : la note est une covariable de prévalence ; les theta du modèle contiennent donc de l'information sur la note via l'a priori, ce qui rendrait circulaire la régression note ~ topics. Les deux versions sont très proches (corrélation par topic 0,987 à 0,998, `robustness_lda_halfsample.csv`), et la régression avec les theta « circulaires » donne des coefficients quasi identiques (`topic_drivers_sensitivity.csv`, modèle theta_with_rating_prior_circular).
- Wizz Air : vocabulaire aligné avec `alignCorpus` sur celui du modèle, puis `fitNewDocuments`. Sensibilité : a priori par covariables (Wizz Air traitée comme low_cost, avec sa note et sa période réelles) ; les écarts changent de moins de 1,5 point (colonne gap_cov_prior de `importance_performance_detail.csv`).
- Part d'un topic pour un groupe = moyenne des proportions par avis.

## 5. Robustesse
- **LDA** (topicmodels, Gibbs, même K, même matrice, alpha = 5) ; appariement glouton des topics sur la corrélation des distributions de mots. Une première version VEM (alpha estimé) donnait des topics dominés par les termes les plus fréquents, peu utiles comme contrôle ; Gibbs est retenu.
- **Demi-échantillon** : STM refait sur 50 % des avis tirés au hasard, topics appariés de même.
- Un topic est marqué stable si les deux corrélations dépassent 0,5. Deux topics sont instables : T3 « Confort et divertissement long-courrier » (corrélation LDA 0,21) et T6 « Personnel au sol, comptoir et documents » (demi-échantillon 0,12). Leurs résultats sont à lire avec prudence.

## 6. Moteurs de satisfaction
- **(a) Note ~ topics** : MCO de la note globale (1 à 10) sur les proportions de topics, avec group et period en contrôles, 13 045 avis concurrents. Les proportions somment à 1 : on retire un topic de référence pour l'estimation, puis on ré-exprime les coefficients en **codage par déviation** (écart à la moyenne des K effets ; le résultat ne dépend pas du topic retiré). Lecture : +10 points de part du topic k, pris uniformément sur les autres topics, sont associés à « coef » points de note. Erreurs-types robustes HC3 (calculées à la main, le paquet sandwich n'étant pas installé). importance = |coef| / max|coef|. Sensibilités : post-Covid seul, low-cost seul, réseau seul, avec Wizz Air, theta avec a priori par note (`topic_drivers_sensitivity.csv`) ; test des différences low-cost contre réseau (`topic_drivers_low_cost_vs_network.csv`). Lecture alternative : effet de la note sur la prévalence STM (`stm_prevalence_by_rating.csv`).
- **(b) Note ~ sous-notes** : 4 sous-notes bien renseignées (seat_comfort, cabin_staff_service, ground_service, value_for_money ; cas complets, n = 9 083) ; coefficients MCO avec SE HC3, importance relative **LMG** (relaimpo, part du R²) et importance par permutation d'une **forêt aléatoire** (300 arbres, %IncMSE). Variante avec food_and_beverages (n = 6 439). Fichier `subrating_drivers.csv`.
- **(c) Topics non couverts** : pour chaque topic, (i) corrélation de sa proportion avec chaque sous-note, (ii) coefficient du topic quand les 4 sous-notes sont ajoutées à la régression (même échantillon), (iii) sous-note qui le couvrirait « naturellement » (choix a priori, d'après le contenu). Un topic est déclaré non couvert si aucune sous-note ne le couvre par construction, s'il reste significatif (p < 0,01) après contrôle des sous-notes et si sa corrélation maximale avec une sous-note reste sous 0,4. Fichiers `topic_coverage.csv` et `r2_text_vs_subratings.csv`.

## 7. Importance-performance Wizz Air
- importance : celle de `topic_drivers.csv` (concurrents).
- wizz_share, competitor_share : parts moyennes en post-Covid (244 avis Wizz Air, 1 605 avis concurrents) ; gap = différence ; test de Welch dans `importance_performance_detail.csv` (gap_p_value).
- wizz_mean_rating_when_topic : note moyenne des avis Wizz Air post-Covid dont le topic est dominant (plus forte proportion). Petits n (colonne n_wizz_dominant : 0 à 100 avis) ; NA si aucun avis.
- rating_contribution (fichier détail) = gap × 10 × coef : écart de note « attendu » du seul fait du mélange de thèmes, à lire comme un ordre de grandeur, pas comme une décomposition causale.

## 8. Mentions de causes (contrôlable ou sectoriel)
Recherche d'expressions dans le texte brut post-Covid (grève et contrôle aérien, météo, files de sécurité et congestion d'aéroport, problème technique, annulation, remboursement ou compensation, frais, service client injoignable) : `cause_mentions_post_covid.csv`. Indicateur grossier (pas de gestion de la négation ni du contexte) ; sert à ordonner, pas à mesurer précisément.

## 9. Limites
- Associations, pas causes : les avis sont auto-sélectionnés (surreprésentation des expériences extrêmes : 79 % des avis Wizz Air post-Covid ont la note 1).
- Le modèle est appris sur les concurrents : un thème propre à Wizz Air qui n'existerait pas chez eux serait absorbé dans les thèmes existants.
- Petits n en post-Covid pour certaines compagnies (Jet2 22, Norwegian 23 avis) et pour les notes moyennes par topic dominant chez Wizz Air.
- Racines anglaises : les rares avis en d'autres langues sont mal représentés.
- Deux topics instables (T3, T6).
