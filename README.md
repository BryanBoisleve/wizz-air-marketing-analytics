# Wizz Air, Rebuilding the Brand After Covid

Projet de groupe du cours Marketing Analytics (contenu généré par les utilisateurs, positionnement, topic modelling, dashboard de marché). Cas pédagogique : Wizz Air n'est pas impliquée. Les avis proviennent d'un site réplique (`appliedmarketinganalytics.com/UGC`, avis collectés jusqu'en mars 2023). Le brief est résumé dans `docs/BRIEF.md`.

L'objectif est de répondre à trois attentes du CEO et du CMO : (1) une carte du marché qui situe Wizz Air face aux low-cost et aux compagnies réseau, (2) les moteurs de satisfaction du marché (ce qui fait bouger la note globale), (3) un dashboard utilisable sans code et rafraîchissable avec de nouveaux avis. Périmètre : 13 compagnies, cabine Economy, focus post-Covid (vols de juillet 2021 et après), pré-Covid en référence. Eurowings est absente du site réplique et remplacée par Volotea (docs/ASSUMPTIONS.md).

## Structure des dossiers

```
config/        airlines.csv : les 13 compagnies, leur identifiant de crawl et leur groupe
R/             01_crawl.R, 02_clean.R, 03_positioning.R, 04_topics.R, 07_recommendation_inputs.R
python/        05_ai_layer.py (couche IA), 06_build_deck.py (deck), deck_lib.py, check_deck_layout.py
data/raw/      CSV bruts du crawl, un par compagnie (non versionnés, voir .gitignore)
data/clean/    reviews.csv (avis nettoyés) et CODEBOOK.md
outputs/       un dossier par étape : clean, positioning, topics, ai, recommendation, dashboard, deck
app/           dashboard Shiny (app.R, README.md)
notebook/      Wizz_Air_Analyse.Rmd et sa version rendue Wizz_Air_Analyse.html
tests/         fausses données pour tester le dashboard
docs/          BRIEF, DATA_CONTRACT, OUTPUT_CONTRACT, ASSUMPTIONS, AGENTS
```

Contrats d'échange : `docs/DATA_CONTRACT.md` (colonnes du CSV propre) et `docs/OUTPUT_CONTRACT.md` (fichiers que le dashboard et le deck lisent dans `outputs/`). Toute décision ambiguë est datée dans `docs/ASSUMPTIONS.md`.

## Prérequis

- **R 4.6** (Homebrew : `brew install r`). Packages : tidyverse (dplyr, readr, stringr, tidyr, purrr, ggplot2, lubridate), rvest, jsonlite, knitr, rmarkdown, DT, plotly, shiny, bslib, quanteda, SnowballC, stm, topicmodels, randomForest, relaimpo, et les packages utilisés par `R/03_positioning.R` (voir son en-tête). Les versions utilisées pour les topics sont dans `outputs/topics/sessionInfo.txt`, celles du notebook en fin de `notebook/Wizz_Air_Analyse.html`.
- **Pandoc** pour rendre le notebook : celui de RStudio convient. Avant de lancer R en ligne de commande, indiquer son dossier, par exemple `export RSTUDIO_PANDOC=/Applications/RStudio.app/Contents/Resources/app/quarto/bin/tools/aarch64`.
- **Environnement Python** pour la couche IA et le deck : `python3 -m venv .venv`, puis `.venv/bin/pip install transformers torch scikit-learn vaderSentiment pandas numpy matplotlib python-pptx`. Le modèle `cardiffnlp/twitter-roberta-base-sentiment-latest` est téléchargé de Hugging Face au premier lancement (accès réseau nécessaire une fois). Versions utilisées : Python 3.13, transformers 5.27, torch 2.15, scikit-learn 1.10, vaderSentiment 3.3.2, pandas 3.1.
- Toutes les commandes se lancent **depuis la racine du projet** (chemins relatifs, `set.seed(42)` partout).

## Rejouer de bout en bout

Les résultats sont déjà dans `data/clean/` et `outputs/` : il n'est pas nécessaire de tout rejouer pour lire les livrables. Ordre complet :

| Étape | Commande | Durée indicative | Sortie |
|---|---|---|---|
| 1. Crawl | `Rscript R/01_crawl.R` | environ 15 minutes (pause de 2,5 s entre requêtes) | `data/raw/*.csv` |
| 2. Nettoyage | `Rscript R/02_clean.R` | quelques secondes | `data/clean/reviews.csv`, `outputs/clean/` |
| 3. Positionnement | `Rscript R/03_positioning.R` | quelques minutes au plus (non chronométré) | `outputs/positioning/` |
| 4. Topics (STM) | `Rscript R/04_topics.R` | environ 16 minutes (dont 13 pour searchK) | `outputs/topics/` |
| 5. Couche IA | `.venv/bin/python python/05_ai_layer.py` | environ 5 minutes (cache dans `outputs/ai/cache/`) | `outputs/ai/` |
| 6. Chiffres d'appui de la recommandation | `Rscript R/07_recommendation_inputs.R` | quelques secondes | `outputs/recommendation/` |
| 7. Deck | `.venv/bin/python python/06_build_deck.py` | quelques secondes | `outputs/deck/Wizz_Air_Marketing_Analytics.pptx` |
| 8. Dashboard | `Rscript -e 'shiny::runApp("app")'` | | application locale |
| 9. Notebook | voir ci-dessous | environ 15 secondes | `notebook/Wizz_Air_Analyse.html` |

Remarques : l'étape 1 ne re-crawle jamais une compagnie dont le CSV existe déjà dans `data/raw/` (supprimer le fichier pour forcer). L'étape 4 accepte `TOPICS_USE_CACHE=1` pour réutiliser le résultat de `searchK`. L'étape 5 reprend où elle s'est arrêtée grâce au cache. Les étapes 3 et 4 doivent être rejouées après toute modification de `data/clean/reviews.csv`, avant de recharger le dashboard.

**Rendre le notebook** (sans réseau, il lit les résultats déjà calculés et n'exécute pas le crawler ni les modèles) :

```sh
export RSTUDIO_PANDOC=/Applications/RStudio.app/Contents/Resources/app/quarto/bin/tools/aarch64
Rscript -e 'rmarkdown::render("notebook/Wizz_Air_Analyse.Rmd")'
```

Le notebook fonctionne aussi lancé depuis `notebook/`.

## Livrables et où les trouver

| Livrable du brief | Fichier |
|---|---|
| Notebook reproductible (code du crawler, nettoyage, analyses, packages et versions) | `notebook/Wizz_Air_Analyse.Rmd` et `notebook/Wizz_Air_Analyse.html` |
| CSV crawlé et codebook | `data/clean/reviews.csv`, `data/clean/CODEBOOK.md` (bruts : `data/raw/`) |
| Dashboard exécutable avec instructions | `app/app.R`, mode d'emploi dans `app/README.md` |
| Présentation | `outputs/deck/Wizz_Air_Marketing_Analytics.pptx` |
| Lectures factuelles des résultats | `outputs/positioning/READING.md`, `outputs/ai/READING.md`, méthodes dans `outputs/topics/METHOD.md` et `outputs/ai/METHOD.md` |
| Aperçus du dashboard | `outputs/dashboard/*.jpg` |

## Ce qui reste à faire par l'équipe

- Compléter le deck : **noms et sections de chaque membre** de l'équipe.
- Enregistrer la **vidéo de 3 minutes maximum** (reportée par l'équipe).
- Remplir les **évaluations des pairs**.
- **Déployer le dashboard** (shinyapps.io, Posit Connect Cloud ou autre) si l'on veut un lien au lieu d'une exécution locale.
- **Déposer le rendu sur Moodle avant le 22 décembre 2026 à 13h** (notebook et HTML, dashboard ou lien, CSV et codebook, deck).
- Relire les limites (section « Limites » du notebook) avant la soutenance : les résultats sont des associations observées dans des avis auto-sélectionnés, pas des causes.
