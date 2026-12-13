# 02_clean.R : cleaning of the crawled reviews -> data/clean/reviews.csv
# Input: data/raw/*.csv; config/airlines.csv. Outputs: data/clean/reviews.csv, outputs/clean/counts.csv
suppressPackageStartupMessages({library(dplyr); library(readr); library(stringr); library(tidyr); library(purrr); library(lubridate)})
set.seed(42)
airlines <- read_csv("config/airlines.csv", show_col_types = FALSE)
files <- list.files("data/raw", pattern = "\\.csv$", full.names = TRUE)
raw <- map_dfr(files, ~ read_csv(.x, show_col_types = FALSE, col_types = cols(.default = col_character())))

sub_cols <- grep("^sub_", names(raw), value = TRUE)
COVID_CUT <- as.Date("2021-07-01")   # mid-2021, see docs/ASSUMPTIONS.md

clean <- raw %>%
  left_join(select(airlines, airline, group), by = "airline") %>%
  mutate(
    across(all_of(sub_cols), as.numeric),
    overall_rating = as.numeric(overall_rating),
    published = as.Date(published),
    flown = suppressWarnings(parse_date_time(date_flown, orders = c("B Y", "bY", "Y-m"), quiet = TRUE)) %>% as.Date(),
    review_date = coalesce(flown, published),
    date_source = if_else(!is.na(flown), "date_flown", "published"),
    period = case_when(is.na(review_date) ~ NA_character_,
                       review_date >= COVID_CUT ~ "post_covid", TRUE ~ "pre_covid"),
    cabin = str_remove(cabin, "\\s*Class$") %>% str_squish(),
    route = route %>% str_replace_all("\\s+", " ") %>% str_squish() %>% str_to_title(),
    recommended = case_when(str_to_lower(recommended) == "yes" ~ TRUE,
                            str_to_lower(recommended) == "no" ~ FALSE, TRUE ~ NA),
    verified = as.logical(verified),
    title = str_squish(title), text = str_squish(text)
  ) %>%
  filter(!is.na(overall_rating), !is.na(text), nchar(text) >= 20) %>%
  distinct(airline, title, text, .keep_all = TRUE) %>%
  mutate(review_id = paste0(str_replace_all(str_to_lower(airline), "[^a-z0-9]+", "_"), "_", review_site_id)) %>%
  select(review_id, airline, group, cabin, review_date, date_source, period, title, text,
         overall_rating, all_of(sub_cols), route, aircraft, traveller_type, recommended, verified)

dir.create("data/clean", recursive = TRUE, showWarnings = FALSE)
dir.create("outputs/clean", recursive = TRUE, showWarnings = FALSE)
write_csv(clean, "data/clean/reviews.csv")

counts <- clean %>% count(airline, group, cabin = cabin == "Economy", period, name = "n_reviews") %>%
  mutate(cabin = if_else(cabin, "Economy", "Other")) %>% arrange(group, airline, cabin, period)
write_csv(counts, "outputs/clean/counts.csv")

miss <- clean %>% summarise(across(everything(), ~ round(mean(is.na(.x)), 3))) %>%
  pivot_longer(everything(), names_to = "column", values_to = "share_missing")
write_csv(miss, "outputs/clean/missing.csv")
message("Clean reviews: ", nrow(clean), " (of which Economy: ", sum(clean$cabin == "Economy", na.rm = TRUE), ")")
print(counts, n = 100)
