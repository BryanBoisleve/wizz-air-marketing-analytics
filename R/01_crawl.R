# 01_crawl.R : crawl du site d'avis réplique (cours Marketing Analytics, ESSEC x CentraleSupélec)
# Usage : Rscript R/01_crawl.R [max_pages_par_compagnie]   (sans argument : tout crawler)
# - Un CSV brut par compagnie dans data/raw/ ; une compagnie déjà crawlée n'est PAS recrawlée.
# - Pause entre requêtes. Les noms d'auteurs ne sont pas conservés (pseudonymes, inutiles).
suppressPackageStartupMessages({library(rvest); library(dplyr); library(purrr); library(stringr); library(readr); library(tibble)})

BASE <- "http://www.appliedmarketinganalytics.com"
PAUSE <- 2.5
args <- commandArgs(trailingOnly = TRUE)
max_pages <- if (length(args) >= 1) as.integer(args[1]) else Inf
airlines <- read_csv("config/airlines.csv", show_col_types = FALSE)
dir.create("data/raw", recursive = TRUE, showWarnings = FALSE)

get_page <- function(url, tries = 8) {
  for (i in seq_len(tries)) {
    out <- tryCatch(read_html(url), error = function(e) NULL)
    if (!is.null(out)) return(out)
    Sys.sleep(PAUSE * i * 3)
  }
  stop("Echec de lecture : ", url)
}

n_pages <- function(doc) {
  hrefs <- doc %>% html_elements("a") %>% html_attr("href")
  p <- str_match(hrefs, "/page/(\\d+)/")[, 2]
  p <- suppressWarnings(as.integer(p)); p <- p[!is.na(p)]
  if (length(p) == 0) 1L else max(p)
}

star <- function(node) {
  v <- node %>% html_attr("aria-label") %>% str_extract("^\\d+")
  suppressWarnings(as.numeric(v))
}

parse_review <- function(a, airline) {
  rows <- a %>% html_elements("table.review-ratings tr")
  hdr <- rows %>% html_element("td.review-rating-header") %>% html_attr("class") %>%
    str_remove("review-rating-header") %>% str_trim()
  rec <- list(); sub <- list()
  for (i in seq_along(rows)) {
    cell <- rows[[i]] %>% html_elements("td") %>% .[[2]]
    if (str_detect(html_attr(cell, "class") %||% "", "review-rating-stars")) {
      sub[[hdr[i]]] <- star(cell)
    } else {
      rec[[hdr[i]]] <- html_text2(cell)
    }
  }
  txt <- a %>% html_element(".text_content") %>% html_text2() %>%
    str_remove("^[^|]{0,40}Trip Verified\\s*\\|\\s*") %>% str_remove("^[^|]{0,40}Not Verified\\s*\\|\\s*") %>% str_squish()
  tibble(
    airline = airline,
    review_site_id = a %>% html_attr("class") %>% str_extract("review-\\d+") %>% str_remove("review-"),
    published = a %>% html_element("meta[itemprop='datePublished']") %>% html_attr("content"),
    overall_rating = a %>% html_element("[itemprop='ratingValue']") %>% html_text() %>% as.numeric(),
    title = a %>% html_element("h2.text_header") %>% html_text2() %>% str_remove_all('^"|"$'),
    text = txt,
    verified = str_detect(a %>% html_element(".text_content") %>% html_text2(), "Trip Verified"),
    traveller_type = rec[["type_of_traveller"]] %||% NA_character_,
    cabin = rec[["cabin_flown"]] %||% NA_character_,
    route = rec[["route"]] %||% NA_character_,
    date_flown = rec[["date_flown"]] %||% NA_character_,
    aircraft = rec[["aircraft"]] %||% NA_character_,
    recommended = rec[["recommended"]] %||% NA_character_,
    sub = list(sub)
  )
}

crawl_airline <- function(name, slug) {
  out <- file.path("data/raw", paste0(slug, ".csv"))
  if (file.exists(out)) { message("Deja crawle, on saute : ", name); return(invisible(NULL)) }
  first <- get_page(sprintf("%s/UGC/airline-reviews/%s/", BASE, slug))
  total <- n_pages(first); total <- min(total, max_pages)
  message(sprintf("%s : %d page(s)", name, total))
  pages <- list(first)
  if (total > 1) for (p in 2:total) {
    Sys.sleep(PAUSE)
    pages[[p]] <- get_page(sprintf("%s/UGC/airline-reviews/%s/page/%d/", BASE, slug, p))
  }
  df <- map_dfr(pages, function(doc) {
    arts <- doc %>% html_elements("article[itemprop='review']")
    map_dfr(arts, parse_review, airline = name)
  })
  subs <- bind_rows(lapply(df$sub, function(s) if (length(s) == 0) tibble(.rows = 1) else as_tibble_row(s)))
  stopifnot(nrow(subs) == nrow(df))
  subs <- rename_with(subs, ~ paste0("sub_", .x))
  df <- bind_cols(select(df, -sub), subs) %>% distinct(review_site_id, .keep_all = TRUE)
  write_csv(df, out)
  message(sprintf("  -> %d avis ecrits dans %s", nrow(df), out))
  Sys.sleep(PAUSE)
}

walk2(airlines$airline, airlines$slug, crawl_airline)
message("Crawl termine.")
