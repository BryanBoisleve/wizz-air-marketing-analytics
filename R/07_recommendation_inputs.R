# 07_recommendation_inputs.R : chiffres d'appui de la recommandation (routes, voyageurs, évolution pré/post Covid)
# Sorties : outputs/recommendation/*.csv. Economy uniquement. set.seed(42).
suppressPackageStartupMessages({library(dplyr); library(readr); library(stringr); library(tidyr)})
set.seed(42)
dir.create("outputs/recommendation", recursive = TRUE, showWarnings = FALSE)
d <- read_csv("data/clean/reviews.csv", show_col_types = FALSE) %>% filter(cabin == "Economy")
d <- d %>% mutate(cat = case_when(overall_rating >= 7 ~ "satisfait", overall_rating <= 4 ~ "insatisfait", TRUE ~ "neutre"))

# 1. Évolution pré/post Covid par compagnie
evo <- d %>% group_by(airline, group, period) %>%
  summarise(n = n(), mean_rating = mean(overall_rating), share_dissatisfied = mean(cat == "insatisfait"), .groups = "drop") %>%
  pivot_wider(names_from = period, values_from = c(n, mean_rating, share_dissatisfied)) %>%
  mutate(delta_rating = mean_rating_post_covid - mean_rating_pre_covid) %>% arrange(delta_rating)
write_csv(evo, "outputs/recommendation/evolution_pre_post.csv")

# 2. Wizz Air post-Covid : types de voyageurs
w <- d %>% filter(airline == "Wizz Air", period == "post_covid")
tt <- w %>% mutate(traveller_type = coalesce(traveller_type, "Non renseigné")) %>%
  group_by(traveller_type) %>% summarise(n = n(), mean_rating = round(mean(overall_rating), 2),
                                         share_dissatisfied = round(mean(cat == "insatisfait"), 3), .groups = "drop") %>% arrange(desc(n))
write_csv(tt, "outputs/recommendation/wizz_traveller_types_post.csv")

# 3. Routes : Wizz Air post-Covid (au moins 8 avis) ; origine ou destination (aéroports les plus cités)
routes <- w %>% filter(!is.na(route)) %>% group_by(route) %>%
  summarise(n = n(), mean_rating = round(mean(overall_rating), 2), share_dissatisfied = round(mean(cat == "insatisfait"), 3), .groups = "drop") %>%
  filter(n >= 5) %>% arrange(mean_rating)
write_csv(routes, "outputs/recommendation/wizz_routes_post.csv")
airports <- w %>% filter(!is.na(route)) %>%
  mutate(end = str_split(route, " To ", simplify = FALSE)) %>%
  rowwise() %>% mutate(a1 = end[1], a2 = if (length(end) > 1) end[2] else NA_character_) %>% ungroup() %>%
  select(overall_rating, cat, a1, a2) %>% pivot_longer(c(a1, a2), values_to = "airport") %>% filter(!is.na(airport), airport != "") %>%
  mutate(airport = str_squish(str_remove(airport, " Via .*"))) %>%
  group_by(airport) %>% summarise(n = n(), mean_rating = round(mean(overall_rating), 2), share_dissatisfied = round(mean(cat == "insatisfait"), 3), .groups = "drop") %>%
  filter(n >= 8) %>% arrange(desc(n))
write_csv(airports, "outputs/recommendation/wizz_airports_post.csv")

# 4. Sous-notes Wizz Air vs groupes (post-Covid, Economy)
sc <- grep("^sub_", names(d), value = TRUE)
subs <- d %>% filter(period == "post_covid") %>% mutate(grp = if_else(airline == "Wizz Air", "Wizz Air", group)) %>%
  group_by(grp) %>% summarise(across(all_of(sc), ~ round(mean(.x, na.rm = TRUE), 2)), .groups = "drop")
write_csv(subs, "outputs/recommendation/subratings_wizz_vs_groups_post.csv")

# 5. Part de recommandation (recommended) Wizz Air vs groupes, post-Covid
rec <- d %>% filter(period == "post_covid") %>% mutate(grp = if_else(airline == "Wizz Air", "Wizz Air", group)) %>%
  group_by(grp) %>% summarise(n = sum(!is.na(recommended)), share_recommended = round(mean(recommended, na.rm = TRUE), 3), .groups = "drop")
write_csv(rec, "outputs/recommendation/recommended_share_post.csv")

# 6. Wizz Air : évolution trimestrielle de la note (tendance post-Covid)
q <- d %>% filter(airline == "Wizz Air", !is.na(review_date), review_date >= as.Date("2019-01-01")) %>%
  mutate(quarter = paste0(format(review_date, "%Y"), "-T", ceiling(as.integer(format(review_date, "%m")) / 3))) %>%
  group_by(quarter) %>% summarise(n = n(), mean_rating = round(mean(overall_rating), 2), .groups = "drop") %>% arrange(quarter)
write_csv(q, "outputs/recommendation/wizz_quarterly.csv")
message("OK : outputs/recommendation/")
print(head(evo, 13)); print(tt); print(head(routes, 8)); print(head(airports, 10)); print(subs); print(rec); print(q, n = 30)
