# Lecture des figures de positionnement (avis Economy)

Généré par R/03_positioning.R. Base : 14223 avis Economy avec note et période ; post-Covid = vols de juillet 2021 et après (1849 avis). Satisfait = note de 7 ou plus, insatisfait = 4 ou moins, neutre = 5 ou 6.
**Petit n (moins de 50 avis post-Covid)** : Jet2 (n=22), Norwegian (n=23). Leurs positions et parts sont instables et signalées par * (cercle creux) sur les cartes ; ne pas les citer comme concurrents établis sans réserve.

Chiffres post-Covid de référence. Wizz Air : note moyenne 1.92, satisfaits 9.0 %, neutres 1.6 %, insatisfaits 89.3 % (n=244), 11e rang sur 13 en part de satisfaits (1 = la plus élevée).
- Low-cost : note moyenne 3.54, satisfaits 27.4 %, insatisfaits 70.0 % (n=533)
- Compagnies réseau : note moyenne 2.82, satisfaits 15.5 %, insatisfaits 79.6 % (n=1072)

## Méthode
- ACP relative : pour chaque période, moyenne par compagnie de 4 sous-notes bien renseignées (seat_comfort, cabin_staff_service, ground_service, value_for_money), exprimée en écart à la moyenne du marché de la période (tous avis Economy poolés), puis prcomp(center = TRUE, scale. = TRUE). Une cellule compagnie x sous-note n'entre dans l'ACP que si elle compte au moins 10 notes.
- Variance expliquée (ACP pré-Covid) : axe 1 91.8 %, axe 2 4.1 %. ACP post-Covid propre : axe 1 96.3 %, axe 2 2.1 %.
- Fichier pca_scores.csv : period = all (ACP ajustée sur toutes les périodes), pre_covid (ACP pré-Covid), post_covid (points post-Covid PROJETÉS dans l'ACP pré-Covid, donc comparables aux points pré-Covid). La carte post-Covid de la figure 04 utilise l'ajustement propre post-Covid, fourni dans pca_scores_postcovid_own_fit.csv.
- Carte moyennes simples (method = means) : x = moyenne value_for_money, y = moyenne cabin_staff_service (valeurs brutes de 1 à 5). Choix : ces deux sous-notes sont les mieux renseignées et opposent prix et service ; pas d'ACP dans ce cas, loadings fixés à (1,0) et (0,1).
- Test de sensibilité : même ACP avec food_and_beverages (pca_scores_food_sensitivity.csv).

## Figure 01 : distribution des notes post-Covid (01_distribution_notes_postcovid.png)
Wizz Air a 79.1 % de notes de 1 et 3.3 % de notes de 10 (n=244), pour une note moyenne de 1.92 : la distribution est polarisée aux deux extrémités comme celle du marché.
Parts de notes de 1 les plus élevées : Wizz Air (79.1 %) puis Vueling (73.8 %).
Comparaison des notes moyennes : Wizz Air 1.92 contre 3.54 pour les low-cost et 2.82 pour les compagnies réseau ; les concurrents directs sont donc à chercher parmi les low-cost, et cette figure ne dit rien des positions libres (voir figures 04 et 05).

## Figure 02 : parts de satisfaits et d'insatisfaits post-Covid (02_parts_satisfaits_insatisfaits_postcovid.png)
Wizz Air : 9.0 % de satisfaits et 89.3 % d'insatisfaits, soit le 11e rang sur 13 en part de satisfaits.
Groupes poolés : low-cost 27.4 % satisfaits et 70.0 % insatisfaits ; réseau 15.5 % satisfaits et 79.6 % insatisfaits.
Les compagnies dont la part de satisfaits est la plus proche de celle de Wizz Air sont Austrian Airlines (8.0 %), Turkish Airlines (10.4 %), Lufthansa (11.1 %) ; ce rapprochement de niveau de satisfaction ne dit rien des positions libres, qui se lisent sur les cartes.

## Figure 03 : heatmap des sous-notes post-Covid (03_heatmap_sous_notes_postcovid.png)
Écart le moins défavorable de Wizz Air au marché : value_for_money 1.64 contre 2.04 pour le marché post-Covid (n=244 notes pour Wizz Air) ; écart le plus défavorable : inflight_entertainment 1.15 contre 2.18 pour le marché post-Covid (n=79 notes pour Wizz Air) (écart = moyenne Wizz Air moins moyenne du marché poolé).
Les sous-notes entertainment et wifi sont très peu renseignées chez les low-cost (voir n dans les cases ; cases pâles sous 20 notes) et ne sont pas utilisées pour les cartes ; food_and_beverages a 107 notes pour Wizz Air post-Covid.
Les positions libres ne se lisent pas sur ce tableau mais sur les cartes 04 et 05.

## Figure 04 : carte ACP relative post-Covid (04_carte_acp_relative_postcovid.png)
Wizz Air est en (-2.30 ; -0.24) sur les axes 1 et 2 ; écarts post-Covid à la moyenne du marché (échelle 1 à 5) : seat_comfort -0.51, cabin_staff_service -0.56, ground_service -0.43, value_for_money -0.41. Axe 1 : ground_service (+0.50), cabin_staff_service (+0.50), value_for_money (+0.50), seat_comfort (+0.50). Axe 2 : value_for_money (-0.61), seat_comfort (+0.59), cabin_staff_service (+0.38), ground_service (-0.36).
Concurrents les plus proches (distance euclidienne dans le plan 1-2) : Vueling 0.35, Austrian Airlines 1.00, Turkish Airlines 1.16.
Position la plus éloignée de toute compagnie, à l'intérieur de l'enveloppe des points : (0.27 ; -0.62), à 0.88 de British Airways ; elle correspond à des écarts standardisés de seat_comfort -0.23, cabin_staff_service -0.10, ground_service +0.36, value_for_money +0.51, mais reste une extrapolation sur 13 compagnies et non un marché mesuré.

## Figure 05 : carte des moyennes simples post-Covid (05_carte_moyennes_postcovid.png)
Wizz Air est à 1.64 en rapport qualité-prix et 1.99 en personnel de cabine (moyennes de 1 à 5, n=244 et 196 notes).
Voisins directs sur cette carte : Vueling 0.13, Lufthansa 0.43, Turkish Airlines 0.45 ; avec l'ACP relative : Vueling, Austrian Airlines, Turkish Airlines ; avec l'ACP incluant food_and_beverages : Vueling, Austrian Airlines, Ryanair. Voisins communs entre ACP relative et moyennes : Vueling, Turkish Airlines.
Position la plus éloignée de toute compagnie dans l'enveloppe des points : (3.01 ; 3.34) (prix, personnel), à 0.36 de Norwegian.

## Figure 06 : mouvements pré-Covid vers post-Covid (06_carte_pre_post_fleches.png)
Flèches pour Wizz Air et ses 3 voisins post-Covid dans l'espace pré-Covid (distance de la projection) :
   - Austrian Airlines : de (0.59 ; -0.21) à (-1.21 ; 0.07), déplacement 1.82
   - Turkish Airlines : de (-0.48 ; 0.13) à (-1.06 ; 0.23), déplacement 0.59
   - Vueling : de (-3.80 ; -0.17) à (-2.35 ; -0.13), déplacement 1.45
   - Wizz Air : de (-3.04 ; 0.23) à (-2.45 ; 0.08), déplacement 0.61
Dans l'espace pré-Covid, Wizz Air se déplace de 0.61 (distance euclidienne) ; son voisin le plus proche pré-Covid était Vueling (0.86), post-Covid projeté : Vueling (0.23).
Les positions sont relatives au marché de chaque période : un déplacement signale un changement de rang par rapport aux autres compagnies, pas une hausse ou une baisse absolue des notes ; les positions libres sont celles de la figure 04.

## Concurrents les plus proches de Wizz Air (distance euclidienne)

ACP relative post-Covid, ajustement propre (plan 1-2, figure 04) :
1. Vueling (Low-cost, 61 avis post-Covid) : distance 0.35
2. Austrian Airlines (Compagnies réseau, 88 avis post-Covid) : distance 1.00
3. Turkish Airlines (Compagnies réseau, 289 avis post-Covid) : distance 1.16
4. Ryanair (Low-cost, 193 avis post-Covid) : distance 1.31
5. Lufthansa (Compagnies réseau, 323 avis post-Covid) : distance 1.32

ACP relative, post-Covid projeté dans l'espace pré-Covid (figure 06) :
1. Vueling (Low-cost, 61 avis post-Covid) : distance 0.23
2. Austrian Airlines (Compagnies réseau, 88 avis post-Covid) : distance 1.24
3. Turkish Airlines (Compagnies réseau, 289 avis post-Covid) : distance 1.40
4. Ryanair (Low-cost, 193 avis post-Covid) : distance 1.64
5. Lufthansa (Compagnies réseau, 323 avis post-Covid) : distance 1.74

Moyennes simples post-Covid (x = value_for_money, y = cabin_staff_service, figure 05) :
1. Vueling (Low-cost, 61 avis post-Covid) : distance 0.13
2. Lufthansa (Compagnies réseau, 323 avis post-Covid) : distance 0.43
3. Turkish Airlines (Compagnies réseau, 289 avis post-Covid) : distance 0.45
4. Austrian Airlines (Compagnies réseau, 88 avis post-Covid) : distance 0.54
5. Ryanair (Low-cost, 193 avis post-Covid) : distance 0.62

Test de sensibilité, ACP avec food_and_beverages (ajustement post-Covid propre) :
1. Vueling (Low-cost, 61 avis post-Covid) : distance 0.28
2. Austrian Airlines (Compagnies réseau, 88 avis post-Covid) : distance 0.95
3. Ryanair (Low-cost, 193 avis post-Covid) : distance 1.30
4. Lufthansa (Compagnies réseau, 323 avis post-Covid) : distance 1.30
5. Turkish Airlines (Compagnies réseau, 289 avis post-Covid) : distance 1.86

## Limites
- Moyennes post-Covid par compagnie calculées sur peu d'avis pour Jet2 (n=22), Norwegian (n=23).
- ACP sur 13 points (ou moins si une cellule compagnie x sous-note a moins de 10 notes) et 4 variables : descriptive, aucune inférence ; les axes sont instables si une compagnie change.
- Positions relatives au marché de la période : la hausse ou la baisse globale du marché est effacée.
- Les positions libres sont des extrapolations géométriques dans l'enveloppe des points, pas des segments de clientèle observés.
