# Contrat de données (version 0, provisoire)

Statut : les noms des 7 sous-notes et les champs optionnels (date, type de voyageur, recommandation) sont **à confirmer par le test de crawl** (agent A). Tant que ce n'est pas fait, ne pas coder en dur ces noms : les lire dans `config/subratings.csv` une fois créé.

## Fichiers
- `data/raw/<airline_slug>.csv` : sortie brute du crawl, une ligne par avis, colonnes telles que trouvées sur le site.
- `data/clean/reviews.csv` : avis nettoyés, une ligne par avis (voir colonnes).
- `data/clean/CODEBOOK.md` : définition de chaque colonne, valeurs possibles, taux de manquants.
- `outputs/<agent>/` : un dossier par agent ; un agent n'écrit que dans le sien.

## Colonnes de data/clean/reviews.csv
| Colonne | Type | Description |
|---|---|---|
| review_id | texte | identifiant stable (hash de airline + titre + texte) |
| airline | texte | nom tel que dans config/airlines.csv |
| group | texte | focal, low_cost ou network (depuis config/airlines.csv) |
| cabin | texte | cabine ; l'analyse ne garde que Economy |
| review_date | date ou NA | date de l'avis ou du vol si disponible (à confirmer au crawl) |
| period | texte | pre_covid (avant mi-2021) ou post_covid (mi-2021 et après) ; NA si pas de date |
| title | texte | titre sans le préfixe "Trip Verified" |
| text | texte | corps de l'avis |
| overall_rating | numérique | note globale (échelle à confirmer, probablement 1 à 10) |
| subrating_1 ... subrating_7 | numérique ou NA | les 7 sous-notes, renommées en snake_case une fois leurs noms connus |
| route | texte ou NA | route standardisée "ORI to DEST" |
| aircraft | texte ou NA | type d'avion |
| traveller_type | texte ou NA | si disponible |
| recommended | logique ou NA | si disponible |

## Règles communes
- Encodage UTF-8, séparateur virgule, NA pour les manquants.
- Aucun chemin absolu dans le code ; racine du projet via `here::here()` (R) ou chemins relatifs.
- `set.seed(42)` pour tout aléatoire.
- Toute décision ambiguë est écrite dans `docs/ASSUMPTIONS.md` (date, auteur, choix, raison).
