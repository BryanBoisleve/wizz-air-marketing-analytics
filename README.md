# Wizz Air, Rebuilding the Brand After Covid

Group project for the Marketing Analytics course (user-generated content, positioning, topic modelling, market dashboard). Educational case: Wizz Air is not involved. The reviews come from a replica site (`appliedmarketinganalytics.com/UGC`, reviews collected up to March 2023). The brief is summarised in `docs/BRIEF.md`.

The goal is to answer three expectations of the CEO and the CMO: (1) a market map that places Wizz Air against low-cost and network carriers, (2) the market's satisfaction drivers (what moves the overall rating), (3) a dashboard that can be used without code and refreshed with new reviews. Scope: 13 airlines, Economy cabin, post-Covid focus (flights from July 2021 onwards), pre-Covid as a reference. Eurowings is not on the replica site and is replaced by Volotea (docs/ASSUMPTIONS.md).

## Folder structure

```
config/        airlines.csv: the 13 airlines, their crawl identifier and their group
R/             01_crawl.R, 02_clean.R, 03_positioning.R, 04_topics.R, 07_recommendation_inputs.R
python/        05_ai_layer.py (AI layer), 06_build_deck.py (deck), deck_lib.py, check_deck_layout.py
data/raw/      raw crawl CSVs, one per airline (not versioned, see .gitignore)
data/clean/    reviews.csv (cleaned reviews) and CODEBOOK.md
outputs/       one folder per step: clean, positioning, topics, ai, recommendation, dashboard, deck
app/           Shiny dashboard (app.R, README.md)
notebook/      Wizz_Air_Analyse.Rmd and its rendered version Wizz_Air_Analyse.html
tests/         fake data to test the dashboard
docs/          BRIEF, DATA_CONTRACT, OUTPUT_CONTRACT, ASSUMPTIONS, AGENTS
```

Exchange contracts: `docs/DATA_CONTRACT.md` (columns of the clean CSV) and `docs/OUTPUT_CONTRACT.md` (files that the dashboard and the deck read in `outputs/`). Every ambiguous decision is dated in `docs/ASSUMPTIONS.md`.

## Requirements

- **R 4.6** (Homebrew: `brew install r`). Packages: tidyverse (dplyr, readr, stringr, tidyr, purrr, ggplot2, lubridate), rvest, jsonlite, knitr, rmarkdown, DT, plotly, shiny, bslib, quanteda, SnowballC, stm, topicmodels, randomForest, relaimpo, and the packages used by `R/03_positioning.R` (see its header). The versions used for the topics are in `outputs/topics/sessionInfo.txt`, those of the notebook at the end of `notebook/Wizz_Air_Analyse.html`.
- **Pandoc** to render the notebook: the one bundled with RStudio works. Before running R on the command line, set its folder, for example `export RSTUDIO_PANDOC=/Applications/RStudio.app/Contents/Resources/app/quarto/bin/tools/aarch64`.
- **Python environment** for the AI layer and the deck: `python3 -m venv .venv`, then `.venv/bin/pip install transformers torch scikit-learn vaderSentiment pandas numpy matplotlib python-pptx`. The model `cardiffnlp/twitter-roberta-base-sentiment-latest` is downloaded from Hugging Face on first run (network access needed once). Versions used: Python 3.13, transformers 5.27, torch 2.15, scikit-learn 1.10, vaderSentiment 3.3.2, pandas 3.1.
- All commands are run **from the project root** (relative paths, `set.seed(42)` everywhere).

## Replaying end to end

The results are already in `data/clean/` and `outputs/`: there is no need to replay everything to read the deliverables. Full order:

| Step | Command | Approximate duration | Output |
|---|---|---|---|
| 1. Crawl | `Rscript R/01_crawl.R` | about 15 minutes (2.5 s pause between requests) | `data/raw/*.csv` |
| 2. Cleaning | `Rscript R/02_clean.R` | a few seconds | `data/clean/reviews.csv`, `outputs/clean/` |
| 3. Positioning | `Rscript R/03_positioning.R` | a few minutes at most (not timed) | `outputs/positioning/` |
| 4. Topics (STM) | `Rscript R/04_topics.R` | about 16 minutes (13 of them for searchK) | `outputs/topics/` |
| 5. AI layer | `.venv/bin/python python/05_ai_layer.py` | about 5 minutes (cache in `outputs/ai/cache/`) | `outputs/ai/` |
| 6. Recommendation inputs | `Rscript R/07_recommendation_inputs.R` | a few seconds | `outputs/recommendation/` |
| 7. Deck | `.venv/bin/python python/06_build_deck.py` | a few seconds | `outputs/deck/Wizz_Air_Marketing_Analytics.pptx` |
| 8. Dashboard | `Rscript -e 'shiny::runApp("app")'` | | local application |
| 9. Notebook | see below | about 15 seconds | `notebook/Wizz_Air_Analyse.html` |

Notes: step 1 never re-crawls an airline whose CSV already exists in `data/raw/` (delete the file to force it). Step 4 accepts `TOPICS_USE_CACHE=1` to reuse the `searchK` result. Step 5 resumes where it stopped thanks to the cache. Steps 3 and 4 must be replayed after any change to `data/clean/reviews.csv`, before reloading the dashboard.

**Rendering the notebook** (no network needed, it reads the results already computed and does not run the crawler or the models):

```sh
export RSTUDIO_PANDOC=/Applications/RStudio.app/Contents/Resources/app/quarto/bin/tools/aarch64
Rscript -e 'rmarkdown::render("notebook/Wizz_Air_Analyse.Rmd")'
```

The notebook also works when run from `notebook/`.

## Deliverables and where to find them

| Deliverable of the brief | File |
|---|---|
| Reproducible notebook (crawler code, cleaning, analyses, packages and versions) | `notebook/Wizz_Air_Analyse.Rmd` and `notebook/Wizz_Air_Analyse.html` |
| Crawled CSV and codebook | `data/clean/reviews.csv`, `data/clean/CODEBOOK.md` (raw: `data/raw/`) |
| Runnable dashboard with instructions | `app/app.R`, user guide in `app/README.md` |
| Presentation | `outputs/deck/Wizz_Air_Marketing_Analytics.pptx` |
| Factual readings of the results | `outputs/positioning/READING.md`, `outputs/ai/READING.md`, methods in `outputs/topics/METHOD.md` and `outputs/ai/METHOD.md` |
| Dashboard previews | `outputs/dashboard/*.jpg` |

## What the team still has to do

- Complete the deck: **names and sections of each team member**.
- Record the **video of 3 minutes maximum** (postponed by the team).
- Fill in the **peer evaluations**.
- **Deploy the dashboard** (shinyapps.io, Posit Connect Cloud or other) if a link is wanted instead of a local run.
- **Submit on Moodle before 22 December 2026 at 1 pm** (notebook and HTML, dashboard or link, CSV and codebook, deck).
- Re-read the limits (section "Limits" of the notebook) before the defence: the results are associations observed in self-selected reviews, not causes.
