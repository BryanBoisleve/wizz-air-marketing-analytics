# Dashboard de veille Wizz Air (Shiny)

## Packages
shiny, bslib, plotly, DT, dplyr, tidyr (R 4.6 ou plus récent conseillé). Installation : `install.packages(c("shiny", "bslib", "plotly", "DT", "dplyr", "tidyr"))`.

## Lancer le dashboard
Depuis la racine du projet :

```r
shiny::runApp("app")
```

ou en ligne de commande : `Rscript -e 'shiny::runApp("app", port = 4321)'`.

L'application lit uniquement `data/clean/reviews.csv` et les fichiers de `outputs/` listés dans `docs/OUTPUT_CONTRACT.md`. Elle ne fait aucune préparation de données. Si un fichier de `outputs/` est absent, l'onglet concerné affiche un message à la place du graphique ; si `reviews.csv` est absent, tout l'écran l'indique.

La racine des données se règle avec la variable d'environnement `WIZZ_DATA_ROOT` (par défaut, le dossier parent de `app/`, soit la racine du projet).

## Rafraîchir avec de nouveaux avis
1. `Rscript R/01_crawl.R` : collecte les avis (pauses entre requêtes, pas de re-crawl des pages déjà sauvegardées) et écrit `data/raw/`.
2. `Rscript R/02_clean.R` : nettoie et produit `data/clean/reviews.csv` et `outputs/clean/`.
3. Relancer l'analyse des topics et du positionnement pour régénérer `outputs/topics/` et `outputs/positioning/`.
4. Dans l'application, cliquer sur « Recharger les données » (ou relancer `shiny::runApp("app")`).

## Tester avec de fausses données
```sh
Rscript tests/make_fake_data.R                              # écrit tests/fake/
WIZZ_DATA_ROOT=tests/fake Rscript -e 'shiny::runApp("app")'
```
Pour tester l'absence d'un fichier, supprimer par exemple `tests/fake/outputs/topics/topic_drivers.csv`.

## Contenu
- En-tête : période analysée (filtre global) et 3 chiffres clés (note moyenne Wizz Air, part d'insatisfaits, écart avec la moyenne des low-cost).
- Onglets : Vue marché, Positionnement, Topics et moteurs, Face-à-face, Simulation, Notes pour l'utilisateur.
- Définitions : satisfait = note de 7 ou plus ; insatisfait = note de 4 ou moins (constantes `SAT_MIN` et `INSAT_MAX` en tête de `app.R`).
- Simulation : note prédite = note moyenne actuelle + somme (coefficient x variation de part), d'après `outputs/topics/topic_drivers.csv`. C'est une association, pas une causalité.
