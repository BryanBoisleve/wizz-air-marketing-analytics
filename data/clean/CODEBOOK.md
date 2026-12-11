# Codebook de `data/clean/reviews.csv`

Avis de 13 compagnies collectés sur le site d'avis réplique `appliedmarketinganalytics.com/UGC` (avis jusqu'à mars 2023), produits par `R/01_crawl.R` puis nettoyés par `R/02_clean.R`. Une ligne par avis. Encodage UTF-8, séparateur virgule, `NA` pour les valeurs manquantes. **18 059 lignes, 22 colonnes**, dont 14 223 avis en cabine Economy (seule cabine analysée dans le projet).

## Colonnes

| Colonne | Type | Description | Valeurs | Manquants |
|---|---|---|---|---|
| `review_id` | texte | identifiant stable : nom de compagnie en snake_case, tiret bas, identifiant de l'avis sur le site | ex. `wizz_air_141267` | 0,0 % |
| `airline` | texte | compagnie, nom de `config/airlines.csv` | 13 valeurs (Wizz Air, Ryanair, easyJet, Vueling, Volotea, Norwegian, Jet2, LOT Polish Airlines, Lufthansa, British Airways, Austrian Airlines, Turkish Airlines, Air France) | 0,0 % |
| `group` | texte | groupe de la compagnie | `focal` (Wizz Air), `low_cost`, `network` | 0,0 % |
| `cabin` | texte | cabine déclarée, sans le mot « Class » | Economy, Premium Economy, Business, First ; 6 avis NA | 0,0 % (6 avis) |
| `review_date` | date | date de référence de l'avis : date du vol si connue, sinon date de publication | du 2009-12 au 2023-03 | 0,0 % |
| `date_source` | texte | origine de `review_date` | `date_flown` (13 685 avis, 76 %), `published` (4 374 avis) | 0,0 % |
| `period` | texte | période par rapport à la coupure du 1er juillet 2021 | `pre_covid`, `post_covid` | 0,0 % |
| `title` | texte | titre de l'avis, guillemets retirés | texte libre (anglais en grande majorité) | 0,0 % |
| `text` | texte | corps de l'avis, sans le préfixe « Trip Verified » ; au moins 20 caractères | texte libre | 0,0 % |
| `overall_rating` | numérique | note globale | entiers de 1 à 10 | 0,0 % |
| `sub_seat_comfort` | numérique | sous-note confort du siège | entiers de 1 à 5 | 6,6 % |
| `sub_cabin_staff_service` | numérique | sous-note service du personnel de cabine | 1 à 5 | 7,0 % |
| `sub_food_and_beverages` | numérique | sous-note restauration | 1 à 5 | 26,9 % |
| `sub_inflight_entertainment` | numérique | sous-note divertissement à bord | 1 à 5 | 48,4 % |
| `sub_ground_service` | numérique | sous-note service au sol | 1 à 5 | 27,1 % |
| `sub_value_for_money` | numérique | sous-note rapport qualité-prix | 1 à 5 | 0,1 % |
| `sub_wifi_and_connectivity` | numérique | sous-note wifi et connectivité | 1 à 5 | 81,2 % |
| `route` | texte | route déclarée, mise en forme standardisée (espaces normalisés, casse « Titre ») | ex. `London To San Jose Via Paris` | 24,2 % |
| `aircraft` | texte | type d'avion déclaré, texte libre non standardisé | ex. `A320`, `Boeing 737-800` | 64,2 % |
| `traveller_type` | texte | type de voyageur | Solo Leisure, Couple Leisure, Family Leisure, Business | 24,1 % |
| `recommended` | logique | l'auteur recommande la compagnie | `TRUE` (7 895 avis), `FALSE` (10 164 avis) | 0,0 % |
| `verified` | logique | l'avis portait la mention « Trip Verified » sur le site | `TRUE` (6 712 avis), `FALSE` (11 347 avis) | 0,0 % |

Parts de manquants calculées sur les 18 059 lignes du CSV, arrondies au dixième (reproductibles avec `colMeans(is.na(read.csv("data/clean/reviews.csv")))`).

Remarques :
- Les sous-notes sont découvertes dynamiquement par le préfixe `sub_` : toute colonne `sub_*` ajoutée par un futur crawl est reprise par le nettoyage. Une sous-note absente d'un avis est `NA`, jamais 0. Les low-cost ne renseignent pas toujours divertissement, wifi ou restauration : en Economy chez les low-cost, divertissement manque dans 77 % des avis, wifi dans 86 % et restauration dans 48 %.
- `recommended` n'a pas de `NA` dans ce fichier : le site affiche toujours oui ou non.
- Les noms d'auteurs ne sont pas conservés (pseudonymisés sur la réplique, inutiles pour l'analyse).
- Définitions d'analyse (docs/ASSUMPTIONS.md) : satisfait = `overall_rating` >= 7 ; insatisfait = `overall_rating` <= 4 ; neutre = 5 ou 6.

## Règles de nettoyage appliquées (`R/02_clean.R`)

1. Lecture de tous les CSV bruts de `data/raw/` (18 539 lignes pour 13 compagnies), tous champs lus en texte puis convertis.
2. Jointure avec `config/airlines.csv` pour ajouter le groupe.
3. Sous-notes et note globale converties en numérique ; date de publication convertie en date.
4. Date du vol (`date_flown`) analysée aux formats « mois année » ; `review_date` = date du vol, sinon date de publication (`date_source` garde l'origine).
5. `period` : `post_covid` si `review_date` >= 2021-07-01 (mi-2021, comme le brief), sinon `pre_covid`.
6. Cabine : suppression du suffixe « Class » et des espaces superflus.
7. Route : espaces normalisés, casse « Titre » (`str_to_title`).
8. Recommandation : « yes » devient `TRUE`, « no » devient `FALSE`.
9. Préfixe « Trip Verified » (ou « Not Verified ») retiré du texte au crawl ; il est conservé sous forme de l'indicateur `verified`.
10. Suppression des avis sans note globale, sans texte, ou dont le texte fait moins de 20 caractères.
11. Suppression des doublons (même compagnie, même titre, même texte) ; les doublons d'identifiant de site sont déjà retirés au crawl.
12. Espaces multiples réduits dans le titre et le texte.

Résultat : 18 539 lignes brutes, 18 059 avis propres.

## Tailles : avis par compagnie

| Compagnie | Groupe | Avis (toutes cabines) | Avis Economy |
|---|---|---|---|
| Wizz Air | focal | 1 187 | 1 178 |
| Ryanair | low_cost | 2 001 | 1 984 |
| easyJet | low_cost | 1 341 | 1 330 |
| Vueling | low_cost | 1 089 | 1 068 |
| Volotea | low_cost | 254 | 249 |
| Norwegian | low_cost | 1 230 | 1 109 |
| Jet2 | low_cost | 510 | 509 |
| LOT Polish Airlines | network | 629 | 521 |
| Lufthansa | network | 2 177 | 1 485 |
| British Airways | network | 3 481 | 1 791 |
| Austrian Airlines | network | 672 | 485 |
| Turkish Airlines | network | 2 257 | 1 700 |
| Air France | network | 1 231 | 814 |
| **Total** | | **18 059** | **14 223** |

Par période (Economy) : 12 374 avis pré-Covid et 1 849 post-Covid (dont 244 pour Wizz Air). Le détail compagnie x cabine x période est dans `outputs/clean/counts.csv`, et les parts de manquants (arrondies) dans `outputs/clean/missing.csv`.

Faibles effectifs post-Covid en Economy : Jet2 (22 avis) et Norwegian (23 avis), à manier avec prudence. Eurowings, prévue par le brief, est absente du site réplique et remplacée par Volotea (docs/ASSUMPTIONS.md).
