# Wizz Air passenger review monitor (Shiny dashboard)

## Packages
shiny, bslib, plotly, DT, dplyr, tidyr (R 4.6 or later recommended). Installation: `install.packages(c("shiny", "bslib", "plotly", "DT", "dplyr", "tidyr"))`.

## Launch the dashboard
From the project root:

```r
shiny::runApp("app")
```

or from the command line: `Rscript -e 'shiny::runApp("app", port = 4321)'`.

The app only reads `data/clean/reviews.csv` and the files in `outputs/` listed in `docs/OUTPUT_CONTRACT.md`. It does no data preparation. If a file in `outputs/` is missing, the affected tab shows a message in place of the chart; if `reviews.csv` is missing, the whole screen says so.

The data root is set with the environment variable `WIZZ_DATA_ROOT` (by default, the parent folder of `app/`, that is the project root).

## Refresh with new reviews
1. `Rscript R/01_crawl.R`: collects the reviews (pauses between requests, no re-crawl of pages already saved) and writes `data/raw/`.
2. `Rscript R/02_clean.R`: cleans the data and produces `data/clean/reviews.csv` and `outputs/clean/`.
3. Rerun the topic and positioning analysis to regenerate `outputs/topics/` and `outputs/positioning/`.
4. In the app, click "Reload data" (or relaunch `shiny::runApp("app")`).

## Test with fake data
```sh
Rscript tests/make_fake_data.R                              # writes tests/fake/
WIZZ_DATA_ROOT=tests/fake Rscript -e 'shiny::runApp("app")'
```
To test a missing file, delete for example `tests/fake/outputs/topics/topic_drivers.csv`.

## Contents
- Header: analysis period (global filter) and 3 key figures (Wizz Air average rating, share of dissatisfied passengers, gap vs the low-cost average).
- Tabs: Market overview, Positioning, Topics and drivers, Head-to-head, Simulation, Notes for users.
- Definitions: satisfied = rating of 7 or more; dissatisfied = rating of 4 or less (constants `SAT_MIN` and `INSAT_MAX` at the top of `app.R`).
- Simulation: predicted rating = current average rating + sum (coefficient x share change), based on `outputs/topics/topic_drivers.csv`. This is an association, not causation.

## Publishing and tests

- The online version (https://bryan-boisleve.shinyapps.io/wizz-air-review-monitor/) is published from the `deploy/` folder at the project root. Rebuild it with `Rscript R/08_make_deploy_bundle.R`, then `rsconnect::deployApp("deploy")`.
- `Rscript tests/test_server.R` renders every output for the three periods (99 checks).
