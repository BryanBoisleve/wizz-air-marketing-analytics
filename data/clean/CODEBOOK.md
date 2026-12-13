# Codebook of `data/clean/reviews.csv`

Reviews of 13 airlines collected from the replica review site `appliedmarketinganalytics.com/UGC` (reviews up to March 2023), produced by `R/01_crawl.R` and then cleaned by `R/02_clean.R`. One row per review. UTF-8 encoding, comma separator, `NA` for missing values. **18,059 rows, 22 columns**, of which 14,223 reviews are in the Economy cabin (the only cabin analysed in the project).

## Columns

| Column | Type | Description | Values | Missing |
|---|---|---|---|---|
| `review_id` | text | stable identifier: airline name in snake_case, underscore, review identifier on the site | e.g. `wizz_air_141267` | 0.0% |
| `airline` | text | airline, name from `config/airlines.csv` | 13 values (Wizz Air, Ryanair, easyJet, Vueling, Volotea, Norwegian, Jet2, LOT Polish Airlines, Lufthansa, British Airways, Austrian Airlines, Turkish Airlines, Air France) | 0.0% |
| `group` | text | airline group | `focal` (Wizz Air), `low_cost`, `network` | 0.0% |
| `cabin` | text | declared cabin, without the word "Class" | Economy, Premium Economy, Business, First; 6 reviews NA | 0.0% (6 reviews) |
| `review_date` | date | reference date of the review: flight date if known, otherwise publication date | from 2009-12 to 2023-03 | 0.0% |
| `date_source` | text | origin of `review_date` | `date_flown` (13,685 reviews, 76%), `published` (4,374 reviews) | 0.0% |
| `period` | text | period relative to the cut-off of 1 July 2021 | `pre_covid`, `post_covid` | 0.0% |
| `title` | text | review title, quotation marks removed | free text (mostly English) | 0.0% |
| `text` | text | review body, without the "Trip Verified" prefix; at least 20 characters | free text | 0.0% |
| `overall_rating` | numeric | overall rating | integers from 1 to 10 | 0.0% |
| `sub_seat_comfort` | numeric | seat comfort sub-rating | integers from 1 to 5 | 6.6% |
| `sub_cabin_staff_service` | numeric | cabin staff service sub-rating | 1 to 5 | 7.0% |
| `sub_food_and_beverages` | numeric | food and beverages sub-rating | 1 to 5 | 26.9% |
| `sub_inflight_entertainment` | numeric | inflight entertainment sub-rating | 1 to 5 | 48.4% |
| `sub_ground_service` | numeric | ground service sub-rating | 1 to 5 | 27.1% |
| `sub_value_for_money` | numeric | value for money sub-rating | 1 to 5 | 0.1% |
| `sub_wifi_and_connectivity` | numeric | wifi and connectivity sub-rating | 1 to 5 | 81.2% |
| `route` | text | declared route, standardised formatting (normalised spaces, "Title" case) | e.g. `London To San Jose Via Paris` | 24.2% |
| `aircraft` | text | declared aircraft type, free non-standardised text | e.g. `A320`, `Boeing 737-800` | 64.2% |
| `traveller_type` | text | traveller type | Solo Leisure, Couple Leisure, Family Leisure, Business | 24.1% |
| `recommended` | logical | the author recommends the airline | `TRUE` (7,895 reviews), `FALSE` (10,164 reviews) | 0.0% |
| `verified` | logical | the review carried the "Trip Verified" label on the site | `TRUE` (6,712 reviews), `FALSE` (11,347 reviews) | 0.0% |

Shares of missing values are computed on the 18,059 rows of the CSV, rounded to one decimal (reproducible with `colMeans(is.na(read.csv("data/clean/reviews.csv")))`).

Notes:
- Sub-ratings are discovered dynamically through the `sub_` prefix: any `sub_*` column added by a future crawl is picked up by the cleaning. A sub-rating absent from a review is `NA`, never 0. Low-cost airlines do not always fill in entertainment, wifi or food: in Economy for low-cost airlines, entertainment is missing in 77% of reviews, wifi in 86% and food in 48%.
- `recommended` has no `NA` in this file: the site always shows yes or no.
- Author names are not kept (pseudonymised on the replica, not useful for the analysis).
- Analysis definitions (docs/ASSUMPTIONS.md): satisfied = `overall_rating` >= 7; dissatisfied = `overall_rating` <= 4; neutral = 5 or 6.

## Cleaning rules applied (`R/02_clean.R`)

1. Reading of all raw CSVs in `data/raw/` (18,539 rows for 13 airlines), all fields read as text and then converted.
2. Join with `config/airlines.csv` to add the group.
3. Sub-ratings and overall rating converted to numeric; publication date converted to a date.
4. Flight date (`date_flown`) parsed from "month year" formats; `review_date` = flight date, otherwise publication date (`date_source` keeps the origin).
5. `period`: `post_covid` if `review_date` >= 2021-07-01 (mid-2021, as in the brief), otherwise `pre_covid`.
6. Cabin: removal of the "Class" suffix and of superfluous spaces.
7. Route: normalised spaces, "Title" case (`str_to_title`).
8. Recommendation: "yes" becomes `TRUE`, "no" becomes `FALSE`.
9. "Trip Verified" (or "Not Verified") prefix removed from the text at crawl time; it is kept as the `verified` flag.
10. Removal of reviews without an overall rating, without text, or whose text is shorter than 20 characters.
11. Removal of duplicates (same airline, same title, same text); duplicates of the site identifier are already removed at crawl time.
12. Multiple spaces reduced in the title and the text.

Result: 18,539 raw rows, 18,059 clean reviews.

## Sizes: reviews by airline

| Airline | Group | Reviews (all cabins) | Economy reviews |
|---|---|---|---|
| Wizz Air | focal | 1,187 | 1,178 |
| Ryanair | low_cost | 2,001 | 1,984 |
| easyJet | low_cost | 1,341 | 1,330 |
| Vueling | low_cost | 1,089 | 1,068 |
| Volotea | low_cost | 254 | 249 |
| Norwegian | low_cost | 1,230 | 1,109 |
| Jet2 | low_cost | 510 | 509 |
| LOT Polish Airlines | network | 629 | 521 |
| Lufthansa | network | 2,177 | 1,485 |
| British Airways | network | 3,481 | 1,791 |
| Austrian Airlines | network | 672 | 485 |
| Turkish Airlines | network | 2,257 | 1,700 |
| Air France | network | 1,231 | 814 |
| **Total** | | **18,059** | **14,223** |

By period (Economy): 12,374 pre-Covid reviews and 1,849 post-Covid reviews (of which 244 for Wizz Air). The airline x cabin x period detail is in `outputs/clean/counts.csv`, and the (rounded) shares of missing values in `outputs/clean/missing.csv`.

Small post-Covid samples in Economy: Jet2 (22 reviews) and Norwegian (23 reviews), to be handled with caution. Eurowings, planned by the brief, is not on the replica site and is replaced by Volotea (docs/ASSUMPTIONS.md).
