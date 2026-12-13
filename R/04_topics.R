# =============================================================================
# R/04_topics.R : topic model (STM) of competitors' Economy reviews, satisfaction
# drivers, application to Wizz Air and importance-performance view.
# Run from the project root:  Rscript R/04_topics.R
# Input   : data/clean/reviews.csv
# Outputs : outputs/topics/ (see docs/OUTPUT_CONTRACT.md) + figures/
# Option  : environment variable TOPICS_USE_CACHE=1 to reuse
#           outputs/topics/cache/searchK.rds (by default, everything is recomputed).
# =============================================================================

suppressPackageStartupMessages({
  library(readr); library(dplyr); library(tidyr); library(ggplot2)
  library(quanteda); library(stm); library(topicmodels)
  library(relaimpo); library(randomForest); library(splines)
})

set.seed(42)
out_dir <- "outputs/topics"
fig_dir <- file.path(out_dir, "figures")
cache_dir <- file.path(out_dir, "cache")
dir.create(fig_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(cache_dir, recursive = TRUE, showWarnings = FALSE)
use_cache <- Sys.getenv("TOPICS_USE_CACHE") == "1"

pal_group <- c(focal = "#C6007E", low_cost = "#2A6F97", network = "#8A8F98")
lab_group <- c(focal = "Wizz Air", low_cost = "Low-cost", network = "Network carriers")
theme_slide <- theme_minimal(base_size = 15) +
  theme(plot.background = element_rect(fill = "white", colour = NA),
        panel.background = element_rect(fill = "white", colour = NA),
        plot.title = element_text(face = "bold", size = 19),
        plot.subtitle = element_text(size = 13, colour = "grey30"),
        plot.caption = element_text(size = 10, colour = "grey40"),
        legend.position = "top", plot.title.position = "plot")
save_fig <- function(p, name, w = 13.33, h = 7.5) {
  ggsave(file.path(fig_dir, name), p, width = w, height = h, dpi = 200, bg = "white")
}
msg <- function(...) cat(format(Sys.time(), "%H:%M:%S"), "|", ..., "\n")

# -----------------------------------------------------------------------------
# 1. Data
# -----------------------------------------------------------------------------
raw <- read_csv("data/clean/reviews.csv", show_col_types = FALSE)
d <- raw %>%
  filter(cabin %in% "Economy", !is.na(overall_rating), !is.na(text),
         !is.na(period), !is.na(group)) %>%
  mutate(is_focal = group == "focal")
sub_cols <- grep("^sub_", names(d), value = TRUE)
msg("Economy reviews kept:", nrow(d), "(competitors:", sum(!d$is_focal),
    ", Wizz Air:", sum(d$is_focal), ")")

# Text cleaning: generic "X customer review" titles removed,
# prefixes "Trip Verified |", "Not Verified |", "✅ Verified Review |" removed.
title_clean <- ifelse(grepl("customer review$", d$title, ignore.case = TRUE), "", d$title)
title_clean[is.na(title_clean)] <- ""
d$body <- trimws(gsub("^\\W*(trip |not )?verified( review)?\\s*\\|", "", d$text,
                      ignore.case = TRUE, perl = TRUE))
d$doc <- paste(title_clean, d$body)

# -----------------------------------------------------------------------------
# 2. Preprocessing
# -----------------------------------------------------------------------------
# 2a. Place names: words from the standardised routes (frequency >= 3), except
#     common English words that appear there by chance.
route_words <- table(unlist(strsplit(tolower(gsub("[^A-Za-z ]", " ", d$route)), " +")))
not_geo <- c("to", "via", "and", "new", "return", "city", "town", "east", "south",
             "nice", "man", "split", "male", "her", "got", "led", "mad", "rich",
             "fort", "saint", "del", "sea", "st", "la", "el", "de", "es", "al",
             "bus", "lima", "kerry")
geo_words <- setdiff(names(route_words)[route_words >= 3 & nchar(names(route_words)) >= 3], not_geo)
geo_extra <- c("uk", "england", "britain", "spain", "spanish", "italy", "italian",
               "germany", "german", "poland", "hungary", "hungarian", "romania",
               "romanian", "bulgaria", "europe", "european", "usa", "america",
               "turkey", "greece", "portugal", "netherlands", "dutch", "norway",
               "sweden", "denmark", "austria", "switzerland", "ireland", "irish",
               "scotland", "french", "english", "israel", "ukraine", "russia")
# 2b. Airlines, brands, alliances
brands <- c("wizz", "wizzair", "wizzar", "ryanair", "ryan", "easyjet", "easy", "jet",
            "vueling", "volotea", "norwegian", "jet2", "jet2com", "jet2holidays",
            "lot", "polish", "lufthansa", "lh", "british", "airways", "ba", "austrian",
            "turkish", "thy", "air", "france", "airfrance", "af", "klm", "swiss",
            "emirates", "qatar", "sas", "eurowings", "germanwings", "iberia",
            "alitalia", "ita", "aegean", "tap", "finnair", "delta", "united",
            "american", "pegasus", "condor", "tui", "thomson", "monarch", "brussels",
            "transavia", "aer", "lingus", "star", "alliance", "skyteam", "oneworld",
            "miles", "flying", "blue", "anadolujet", "sunexpress", "norwegians")
# 2c. Recurring filler words and domain terms present everywhere
fillers <- c("flight", "flights", "airline", "airlines", "fly", "flew", "flying",
             "flown", "review", "reviews", "verified", "trip", "get", "got", "go",
             "went", "going", "take", "took", "make", "made", "one", "two", "us",
             "just", "even", "also", "really", "much", "well", "still", "way",
             "like", "though", "however", "although", "would", "could", "can",
             "will", "said", "say", "day", "days", "time", "times", "since",
             "another", "first", "last", "back", "asked", "around", "see", "know",
             "think", "use", "used", "yet", "bit", "quite", "every", "ever", "etc",
             "next", "came", "come", "want", "need", "let", "put", "given", "give",
             "thing", "things", "anything", "something", "everything", "nothing",
             "via", "que", "con", "der", "die", "und", "les", "una", "por", "para")
stop_all <- unique(c(stopwords("en"), brands, fillers, geo_words, geo_extra))

tk <- tokens(d$doc, remove_punct = TRUE, remove_numbers = TRUE, remove_symbols = TRUE,
             remove_url = TRUE, split_hyphens = TRUE) %>%
  tokens_tolower() %>%
  tokens_remove(stop_all, padding = TRUE) %>%
  tokens_select(min_nchar = 3, padding = TRUE)

# 2d. Bigrams: adjacent pairs (not spanning a removed word thanks to padding)
#     that are frequent (>= 50 competitor reviews) and associated (PMI >= 4 bits).
comp_idx <- which(!d$is_focal)
bg_dfm <- dfm(tokens_ngrams(tk[comp_idx], n = 2, concatenator = " "))
uni <- colSums(dfm(tk[comp_idx]))
bg_n <- colSums(bg_dfm); bg_df <- docfreq(bg_dfm)
bg <- data.frame(bigram = names(bg_n), n = as.numeric(bg_n),
                 docfreq = as.numeric(bg_df[names(bg_n)]), stringsAsFactors = FALSE)
bg <- bg[bg$docfreq >= 50, ]
parts <- strsplit(bg$bigram, " ")
w1 <- vapply(parts, `[`, "", 1); w2 <- vapply(parts, `[`, "", 2)
N_tok <- sum(uni)
bg$pmi <- log2((bg$n / N_tok) / ((uni[w1] / N_tok) * (uni[w2] / N_tok)))
bg <- bg[bg$pmi >= 4, ] %>% arrange(desc(docfreq))
write_csv(bg, file.path(out_dir, "bigrams_kept.csv"))
msg("Bigrams kept:", nrow(bg))

tk <- tokens_compound(tk, phrase(bg$bigram), concatenator = "_") %>%
  tokens_wordstem(language = "english")
dfm_all <- dfm(tk)
dfm_all <- dfm_all[, featnames(dfm_all) != ""]

# 2e. Pruning on the training corpus (competitors): terms present in
#     >= 25 reviews and <= 40% of reviews.
dfm_comp <- dfm_all[comp_idx, ] %>%
  dfm_trim(min_docfreq = 25, docfreq_type = "count") %>%
  dfm_trim(max_docfreq = 0.40, docfreq_type = "prop")
keep_doc <- rowSums(dfm_comp) >= 3          # at least 3 vocabulary terms
comp <- d[comp_idx[keep_doc], ]
comp$group <- factor(comp$group, levels = c("low_cost", "network"))
comp$period <- factor(comp$period, levels = c("pre_covid", "post_covid"))
stm_in <- convert(dfm_comp[keep_doc, ], to = "stm",
                  docvars = as.data.frame(comp[, c("overall_rating", "group", "period")]))
msg("Training corpus:", length(stm_in$documents), "reviews,",
    length(stm_in$vocab), "terms (reviews excluded for < 3 terms:", sum(!keep_doc), ")")
prev_formula <- ~ s(overall_rating, df = 3) + group + period

# -----------------------------------------------------------------------------
# 3. Choice of K (stm::searchK)
# -----------------------------------------------------------------------------
K_grid <- 6:16
sk_file <- file.path(cache_dir, "searchK.rds")
if (use_cache && file.exists(sk_file)) {
  sk <- readRDS(sk_file)
} else {
  msg("searchK on K =", paste(range(K_grid), collapse = " to "), "(several minutes)")
  set.seed(42)
  sk <- searchK(stm_in$documents, stm_in$vocab, K = K_grid, prevalence = prev_formula,
                data = stm_in$meta, init.type = "Spectral", heldout.seed = 42,
                max.em.its = 150, verbose = FALSE,
                cores = max(1, min(4, parallel::detectCores() - 1)))
  saveRDS(sk, sk_file)
}
sk_res <- as.data.frame(lapply(sk$results, unlist))
write_csv(sk_res, file.path(out_dir, "searchK_results.csv"))

# Chosen K: see METHOD.md. Choice made after reading the diagnostics and the
# topics; decision rule: within the interpretable range 8 to 12, the K that keeps
# high coherence without losing exclusivity and beyond which the gain in
# held-out likelihood becomes marginal.
K <- 10

sk_long <- sk_res %>%
  dplyr::select(K, heldout, semcoh, exclus, residual, lbound) %>%
  pivot_longer(-K, names_to = "metric", values_to = "value") %>%
  mutate(metric = factor(metric,
    levels = c("heldout", "semcoh", "exclus", "residual", "lbound"),
    labels = c("Held-out likelihood (higher = better)",
               "Semantic coherence (higher = better)",
               "Exclusivity (higher = better)",
               "Residual dispersion (lower = better)",
               "Lower bound (higher = better)")))
p <- ggplot(sk_long, aes(K, value)) +
  geom_vline(xintercept = K, colour = "#C6007E", linewidth = 1, linetype = "dashed") +
  geom_line(colour = "#2A6F97", linewidth = 1) + geom_point(colour = "#2A6F97", size = 2.5) +
  facet_wrap(~ metric, scales = "free_y", ncol = 3) +
  scale_x_continuous(breaks = K_grid) +
  labs(title = "Choice of the number of topics (stm::searchK)",
       subtitle = sprintf("Economy reviews of the 12 competitors, %s reviews; chosen K = %d (dashed line)",
                          format(length(stm_in$documents), big.mark = ","), K),
       x = "Number of topics K", y = NULL) +
  theme_slide + theme(strip.text = element_text(size = 11, face = "bold"))
save_fig(p, "fig01_searchK_diagnostics.png")

# -----------------------------------------------------------------------------
# 4. Main STM model
# -----------------------------------------------------------------------------
msg("Main STM, K =", K)
fit <- stm(stm_in$documents, stm_in$vocab, K = K, prevalence = prev_formula,
           data = stm_in$meta, init.type = "Spectral", seed = 42,
           max.em.its = 300, verbose = FALSE)
saveRDS(fit, file.path(cache_dir, "stm_fit.rds"))
lt <- labelTopics(fit, n = 10)
beta_stm <- exp(fit$beta$logbeta[[1]])           # K x V
colnames(beta_stm) <- fit$vocab
semcoh <- semanticCoherence(fit, stm_in$documents, M = 10)
exclus <- exclusivity(fit, M = 10)

# Labels (read from prob, frex and typical reviews; see METHOD.md).
# Each label is tied to a signature term: if a future run (new data) moves the
# topics, the label is replaced by "Topic k (to relabel)" and a warning is issued.
label_map <- tibble::tribble(
  ~topic, ~label, ~signature, ~natural_subrating,
  1, "Food and drinks on board", "meal", "sub_food_and_beverages",
  2, "Smooth flight and friendly crew", "friend", "sub_cabin_staff_service",
  3, "Long-haul comfort and entertainment", "entertain", "sub_seat_comfort / sub_inflight_entertainment",
  4, "Seat allocation and pricing", "togeth", "none (partly sub_value_for_money)",
  5, "Passenger assistance and care", "thank", "sub_cabin_staff_service / sub_ground_service",
  6, "Ground staff, desk and documents", "rude", "sub_ground_service",
  7, "Delays, connections and waiting", "delay", "none",
  8, "Lost or damaged baggage", "lost", "none (partly sub_ground_service)",
  9, "Baggage and boarding fees", "charg", "none (partly sub_value_for_money)",
  10, "Cancellations, refunds and customer service", "refund", "none"
)
stopifnot(nrow(label_map) == K)
top_prob <- apply(lt$prob, 1, paste, collapse = ", ")
top_frex <- apply(lt$frex, 1, paste, collapse = ", ")
for (k in seq_len(K)) {
  sig <- label_map$signature[k]
  pool <- c(lt$prob[k, ], lt$frex[k, ])
  if (sig != "" && !(sig %in% pool)) {
    warning(sprintf("Topic %d: signature '%s' missing, label to review", k, sig))
    label_map$label[k] <- sprintf("Topic %d (to relabel)", k)
  }
}
labels <- label_map$label
topic_labels <- tibble(topic = seq_len(K), label = labels,
                       top_terms = apply(lt$prob[, 1:8], 1, paste, collapse = ","))
write_csv(topic_labels, file.path(out_dir, "topic_labels.csv"))
write_csv(tibble(topic = seq_len(K), label = labels, prob = top_prob, frex = top_frex,
                 lift = apply(lt$lift, 1, paste, collapse = ", "),
                 semantic_coherence = round(semcoh, 2), exclusivity = round(exclus, 3)),
          file.path(out_dir, "topic_terms_detail.csv"))

# -----------------------------------------------------------------------------
# 5. Topic proportions for all reviews (competitors and Wizz Air)
# -----------------------------------------------------------------------------
# The proportions used downstream are re-estimated with stm::fitNewDocuments
# and an "Average" prevalence prior (without the rating). Reason: the rating is
# a prevalence covariate of the model; keeping its theta would inject the
# rating into the explanatory variables of the drivers regression
# (circularity). Same procedure for competitors and Wizz Air.
infer_theta <- function(docs, prior = "Average", newData = NULL) {
  if (prior == "Average") {
    fitNewDocuments(model = fit, documents = docs, prevalencePrior = "Average",
                    verbose = FALSE)$theta
  } else {
    fitNewDocuments(model = fit, documents = docs, newData = newData,
                    origData = stm_in$meta, prevalence = prev_formula,
                    prevalencePrior = "Covariate", verbose = FALSE)$theta
  }
}
theta_comp_model <- fit$theta
theta_comp <- infer_theta(stm_in$documents, "Average")
cor_theta <- sapply(seq_len(K), function(k) cor(theta_comp[, k], theta_comp_model[, k]))
msg("Theta correlation (average prior vs covariates), min =", round(min(cor_theta), 3))

wizz <- d[d$is_focal, ]
dfm_wizz <- dfm_match(dfm_all[which(d$is_focal), ], fit$vocab)
wizz_keep <- rowSums(dfm_wizz) >= 3
# convert() drops the terms absent from Wizz Air reviews: we therefore pass its
# own vocabulary to alignCorpus, which re-indexes onto the model vocabulary.
conv_wizz <- suppressWarnings(convert(dfm_wizz[wizz_keep, ], to = "stm"))
al_wizz <- alignCorpus(new = list(documents = conv_wizz$documents, vocab = conv_wizz$vocab),
                       old.vocab = fit$vocab, verbose = FALSE)
stopifnot(length(al_wizz$documents) == sum(wizz_keep))
wizz <- wizz[wizz_keep, ]
theta_wizz <- infer_theta(al_wizz$documents, "Average")
# Sensitivity: covariate-based prior (Wizz Air treated as low_cost,
# with its actual rating and period).
wizz_meta <- data.frame(overall_rating = wizz$overall_rating,
                        group = factor("low_cost", levels = levels(comp$group)),
                        period = factor(wizz$period, levels = levels(comp$period)))
theta_wizz_cov <- infer_theta(al_wizz$documents, "Covariate", newData = wizz_meta)
msg("Wizz Air: reviews projected =", nrow(wizz), "(excluded for < 3 terms:", sum(!wizz_keep), ")")

tcols <- paste0("topic_", seq_len(K))
mk_doc_topics <- function(df, th, focal) {
  colnames(th) <- tcols
  bind_cols(tibble(review_id = df$review_id, airline = df$airline,
                   group = as.character(df$group), period = as.character(df$period),
                   overall_rating = df$overall_rating),
            as_tibble(th), tibble(is_focal = focal))
}
doc_topics <- bind_rows(mk_doc_topics(comp, theta_comp, FALSE),
                        mk_doc_topics(wizz, theta_wizz, TRUE))
doc_topics[tcols] <- round(as.matrix(doc_topics[tcols]), 5)
write_csv(doc_topics, file.path(out_dir, "doc_topics.csv"))

dt_long <- doc_topics %>%
  pivot_longer(all_of(tcols), names_to = "topic", values_to = "share") %>%
  mutate(topic = as.integer(sub("topic_", "", topic)),
         label = labels[topic],
         sat = case_when(overall_rating >= 7 ~ "Satisfied (7 to 10)",
                         overall_rating <= 4 ~ "Dissatisfied (1 to 4)",
                         TRUE ~ "Neutral (5 and 6)"))

# Topic shares (mean of proportions) by airline, group, satisfaction
shares_airline <- dt_long %>% group_by(airline, group, period, topic, label) %>%
  summarise(share = mean(share), n = n(), .groups = "drop") %>% mutate(level = "airline")
shares_group <- dt_long %>% group_by(group, period, topic, label) %>%
  summarise(share = mean(share), n = n(), .groups = "drop") %>%
  mutate(level = "group", airline = NA_character_)
shares_sat <- dt_long %>% filter(!is_focal) %>%
  group_by(group = "competitors", period, sat, topic, label) %>%
  summarise(share = mean(share), n = n(), .groups = "drop") %>%
  mutate(level = "satisfaction", airline = NA_character_)
shares_sat_g <- dt_long %>% group_by(group, period, sat, topic, label) %>%
  summarise(share = mean(share), n = n(), .groups = "drop") %>%
  mutate(level = "satisfaction_group", airline = NA_character_)
topic_shares <- bind_rows(shares_airline, shares_group, shares_sat, shares_sat_g) %>%
  dplyr::select(level, airline, group, period, sat, topic, label, share, n) %>%
  mutate(share = round(share, 4))
write_csv(topic_shares, file.path(out_dir, "topic_shares.csv"))

# -----------------------------------------------------------------------------
# 6. Typical examples per topic (competitors, 3 reviews, distinct airlines if possible)
# -----------------------------------------------------------------------------
ex <- list()
for (k in seq_len(K)) {
  o <- order(theta_comp[, k], decreasing = TRUE)
  o <- o[nchar(comp$body[o]) >= 150][1:60]
  picked <- integer(0)
  for (i in o) {
    if (length(picked) == 3) break
    if (!(comp$airline[i] %in% comp$airline[picked])) picked <- c(picked, i)
  }
  if (length(picked) < 3) picked <- c(picked, setdiff(o, picked))[1:3]
  ex[[k]] <- tibble(topic = k, review_id = comp$review_id[picked],
                    airline = comp$airline[picked],
                    overall_rating = comp$overall_rating[picked],
                    excerpt = substr(gsub("\\s+", " ", comp$body[picked]), 1, 200))
}
topic_examples <- bind_rows(ex)
write_csv(topic_examples, file.path(out_dir, "topic_examples.csv"))

# -----------------------------------------------------------------------------
# 7. Robustness: LDA (topicmodels) with the same K, and STM on a half sample
# -----------------------------------------------------------------------------
msg("Control LDA, K =", K)
dtm <- convert(dfm_comp[keep_doc, ], to = "topicmodels")
# Gibbs: the VEM variant (estimated alpha) gave poorly separated topics,
# dominated by the most frequent terms, hence a poor control point.
lda <- LDA(dtm, k = K, method = "Gibbs",
           control = list(seed = 42, burnin = 300, iter = 700, thin = 100, alpha = 50 / K))
beta_lda <- exp(lda@beta); colnames(beta_lda) <- lda@terms
beta_lda <- beta_lda[, fit$vocab]
cor_lda <- cor(t(beta_stm), t(beta_lda))         # K (STM) x K (LDA)
greedy_match <- function(cm) {
  m <- rep(NA_integer_, nrow(cm)); cm2 <- cm
  for (s in seq_len(nrow(cm))) {
    ij <- which(cm2 == max(cm2, na.rm = TRUE), arr.ind = TRUE)[1, ]
    m[ij[1]] <- ij[2]; cm2[ij[1], ] <- NA; cm2[, ij[2]] <- NA
  }
  m
}
m_lda <- greedy_match(cor_lda)
lda_terms <- terms(lda, 8)

msg("STM on a half sample (stability)")
set.seed(42)
half <- sort(sample(length(stm_in$documents), floor(length(stm_in$documents) / 2)))
half_in <- prepDocuments(stm_in$documents[half], stm_in$vocab, stm_in$meta[half, ],
                         verbose = FALSE)
fit_half <- stm(half_in$documents, half_in$vocab, K = K, prevalence = prev_formula,
                data = half_in$meta, init.type = "Spectral", seed = 42,
                max.em.its = 300, verbose = FALSE)
beta_half <- matrix(0, K, length(fit$vocab), dimnames = list(NULL, fit$vocab))
beta_half[, half_in$vocab] <- exp(fit_half$beta$logbeta[[1]])
cor_half <- cor(t(beta_stm), t(beta_half))
m_half <- greedy_match(cor_half)

# Qualitative reading of the neighbouring K (8 and 12) to justify the choice of K
alt_terms <- bind_rows(lapply(c(8, 12), function(k_alt) {
  f <- stm(stm_in$documents, stm_in$vocab, K = k_alt, prevalence = prev_formula,
           data = stm_in$meta, init.type = "Spectral", seed = 42,
           max.em.its = 300, verbose = FALSE)
  l <- labelTopics(f, n = 8)
  cm <- cor(t(exp(f$beta$logbeta[[1]])), t(beta_stm))
  tibble(K = k_alt, topic = seq_len(k_alt),
         frex = apply(l$frex, 1, paste, collapse = ", "),
         closest_main_topic = apply(cm, 1, which.max),
         cor_closest = round(apply(cm, 1, max), 3))
}))
write_csv(alt_terms, file.path(out_dir, "alt_K_terms.csv"))

robust <- tibble(topic = seq_len(K), label = labels,
                 lda_topic = m_lda,
                 cor_lda = round(cor_lda[cbind(seq_len(K), m_lda)], 3),
                 lda_top_terms = apply(lda_terms[, m_lda, drop = FALSE], 2, paste, collapse = ", "),
                 half_sample_cor = round(cor_half[cbind(seq_len(K), m_half)], 3),
                 cor_theta_avg_vs_cov_prior = round(cor_theta, 3)) %>%
  mutate(stable = cor_lda >= 0.5 & half_sample_cor >= 0.5)
write_csv(robust, file.path(out_dir, "robustness_lda_halfsample.csv"))

# -----------------------------------------------------------------------------
# 8. Satisfaction drivers (a): overall rating ~ topic proportions
# -----------------------------------------------------------------------------
# The proportions sum to 1 (perfect collinearity). The model is estimated without
# a reference topic, then each coefficient is re-expressed as a gap to the
# mean of the K effects (deviation coding): coef_k = effect associated with +10
# points of share for topic k, taken uniformly from the other topics. The SEs
# are HC3 robust SEs, transformed by the same contrast matrix.
hc3 <- function(m) {
  X <- model.matrix(m); e <- residuals(m); h <- hatvalues(m)
  XtXi <- solve(crossprod(X))
  XtXi %*% crossprod(X * (e / (1 - h))) %*% XtXi
}
topic_reg <- function(df, th, controls = c("group", "period")) {
  th10 <- th * 10                                  # units: 10 points of share
  colnames(th10) <- tcols
  dat <- bind_cols(df %>% dplyr::select(overall_rating, any_of(controls)), as_tibble(th10))
  ctr <- controls[sapply(controls, function(v) length(unique(dat[[v]])) > 1)]
  f <- reformulate(c(tcols[-1], ctr), response = "overall_rating")   # ref. = topic 1
  m <- lm(f, data = dat)
  V <- hc3(m)
  b <- c(0, coef(m)[tcols[-1]])
  Vt <- matrix(0, K, K); Vt[-1, -1] <- V[tcols[-1], tcols[-1]]
  C <- diag(K) - 1 / K
  bd <- as.vector(C %*% b); sd <- sqrt(diag(C %*% Vt %*% t(C)))
  tibble(topic = seq_len(K), label = labels, coef = bd, se = sd,
         p_value = 2 * pt(-abs(bd / sd), df = m$df.residual),
         n = nobs(m), r2 = summary(m)$r.squared)
}
drv_main <- topic_reg(comp, theta_comp)
topic_drivers <- drv_main %>%
  mutate(importance = abs(coef) / max(abs(coef))) %>%
  dplyr::select(topic, label, coef, se, p_value, importance) %>%
  mutate(across(c(coef, se, importance), ~ round(.x, 4)), p_value = signif(p_value, 3))
write_csv(topic_drivers, file.path(out_dir, "topic_drivers.csv"))

post <- comp$period == "post_covid"
lc <- comp$group == "low_cost"
drv_sens <- bind_rows(
  drv_main %>% mutate(model = "main_all_competitors"),
  topic_reg(comp[post, ], theta_comp[post, ]) %>% mutate(model = "post_covid_only"),
  topic_reg(comp[lc, ], theta_comp[lc, ]) %>% mutate(model = "low_cost_only"),
  topic_reg(comp[!lc, ], theta_comp[!lc, ]) %>% mutate(model = "network_only"),
  topic_reg(comp, theta_comp_model) %>% mutate(model = "theta_with_rating_prior_circular"),
  topic_reg(bind_rows(comp, wizz %>% mutate(group = "focal")) %>%
              mutate(group = factor(group)), rbind(theta_comp, theta_wizz)) %>%
    mutate(model = "incl_wizz_air")
) %>% mutate(across(c(coef, se, r2), ~ round(.x, 4)), p_value = signif(p_value, 3))
write_csv(drv_sens, file.path(out_dir, "topic_drivers_sensitivity.csv"))

# STM prevalence as a function of the rating (alternative reading of the topic-rating link)
ee <- estimateEffect(seq_len(K) ~ s(overall_rating, df = 3) + group + period, fit,
                     meta = stm_in$meta, uncertainty = "Global")
# mean shares (model theta) for ratings 1 and 10, and smallest
# p-value of the rating spline terms in estimateEffect
prev_by_rating <- tibble(topic = seq_len(K), label = labels,
  share_rating_1 = colMeans(theta_comp_model[comp$overall_rating == 1, ]),
  share_rating_10 = colMeans(theta_comp_model[comp$overall_rating == 10, ]),
  rating_coef_p = sapply(seq_len(K), function(k) {
    s <- summary(ee, topics = k)$tables[[1]]
    min(s[grep("overall_rating", rownames(s)), 4]) }))
write_csv(prev_by_rating %>% mutate(across(where(is.double), ~ signif(.x, 4))),
          file.path(out_dir, "stm_prevalence_by_rating.csv"))

# -----------------------------------------------------------------------------
# 9. Satisfaction drivers (b): sub-ratings
# -----------------------------------------------------------------------------
subs_main <- intersect(c("sub_seat_comfort", "sub_cabin_staff_service",
                         "sub_ground_service", "sub_value_for_money"), sub_cols)
sub_missing <- sapply(sub_cols, function(s) mean(is.na(comp[[s]])))
sub_driver <- function(df, subs, scope) {
  dd <- df[complete.cases(df[, c("overall_rating", subs)]), c("overall_rating", subs)]
  m <- lm(reformulate(subs, "overall_rating"), data = dd)
  V <- hc3(m); b <- coef(m)[subs]; se <- sqrt(diag(V))[subs]
  lmg <- calc.relimp(m, type = "lmg", rela = TRUE)@lmg[subs]
  set.seed(42)
  rf <- randomForest(x = dd[, subs], y = dd$overall_rating, ntree = 300, importance = TRUE)
  imp <- importance(rf, type = 1)[subs, 1]
  tibble(scope = scope, subrating = subs, coef = b, se = se,
         p_value = 2 * pt(-abs(b / se), m$df.residual),
         lmg_share = lmg, rf_inc_mse = imp, rf_share = imp / sum(imp),
         n = nrow(dd), r2 = summary(m)$r.squared)
}
msg("Drivers on sub-ratings (regression, LMG, random forest)")
subrating_drivers <- bind_rows(
  sub_driver(comp, subs_main, "competitors_all"),
  sub_driver(comp[post, ], subs_main, "competitors_post_covid"),
  sub_driver(comp[lc, ], subs_main, "low_cost_all"),
  sub_driver(comp[!lc, ], subs_main, "network_all"),
  sub_driver(comp, c(subs_main, "sub_food_and_beverages"), "competitors_all_with_food")
) %>% mutate(across(c(coef, se, lmg_share, rf_inc_mse, rf_share, r2), ~ round(.x, 4)),
             p_value = signif(p_value, 3))
write_csv(subrating_drivers, file.path(out_dir, "subrating_drivers.csv"))

# -----------------------------------------------------------------------------
# 10. Drivers (c): topics not covered by a sub-rating
# -----------------------------------------------------------------------------
cc <- complete.cases(comp[, c("overall_rating", subs_main)])
cor_sub <- cor(theta_comp[cc, ], as.matrix(comp[cc, subs_main]))
th10 <- theta_comp[cc, ] * 10; colnames(th10) <- tcols
dat_cov <- bind_cols(comp[cc, c("overall_rating", subs_main, "group", "period")], as_tibble(th10))
m_sub <- lm(reformulate(c(subs_main, "group", "period"), "overall_rating"), data = dat_cov)
m_both <- lm(reformulate(c(subs_main, tcols[-1], "group", "period"), "overall_rating"),
             data = dat_cov)
m_top <- lm(reformulate(c(tcols[-1], "group", "period"), "overall_rating"), data = dat_cov)
dev_coef <- function(m) {
  V <- hc3(m); b <- c(0, coef(m)[tcols[-1]]); Vt <- matrix(0, K, K)
  Vt[-1, -1] <- V[tcols[-1], tcols[-1]]; C <- diag(K) - 1 / K
  bd <- as.vector(C %*% b); s <- sqrt(diag(C %*% Vt %*% t(C)))
  list(b = bd, se = s, p = 2 * pt(-abs(bd / s), m$df.residual))
}
dc_both <- dev_coef(m_both); dc_top <- dev_coef(m_top)
# correlations with all sub-ratings (complete pairs), for information
cor_all <- sapply(sub_cols, function(s) {
  ok <- !is.na(comp[[s]])
  apply(theta_comp[ok, ], 2, function(x) cor(x, comp[[s]][ok]))
})
colnames(cor_all) <- paste0("cor_", sub("^sub_", "", sub_cols))
coverage <- tibble(topic = seq_len(K), label = labels,
                   natural_subrating = label_map$natural_subrating,
                   importance = topic_drivers$importance,
                   coef_topics_only_same_sample = round(dc_top$b, 4),
                   coef_after_subratings = round(dc_both$b, 4),
                   p_after_subratings = signif(dc_both$p, 3),
                   share_of_effect_kept = round(dc_both$b / dc_top$b, 3),
                   best_subrating = subs_main[apply(abs(cor_sub), 1, which.max)],
                   max_abs_cor_subrating = round(apply(abs(cor_sub), 1, max), 3)) %>%
  bind_cols(as_tibble(round(cor_all, 3))) %>%
  mutate(not_covered = grepl("^none", natural_subrating) & p_after_subratings < 0.01 &
           max_abs_cor_subrating < 0.4)
write_csv(coverage, file.path(out_dir, "topic_coverage.csv"))
fit_compare <- tibble(model = c("subratings_only", "topics_only", "subratings_plus_topics"),
                      n = nobs(m_sub),
                      r2 = round(c(summary(m_sub)$r.squared, summary(m_top)$r.squared,
                                   summary(m_both)$r.squared), 4))
write_csv(fit_compare, file.path(out_dir, "r2_text_vs_subratings.csv"))

# -----------------------------------------------------------------------------
# 11. Importance-performance for Wizz Air (post-Covid)
# -----------------------------------------------------------------------------
wz_post <- wizz$period == "post_covid"
cp_post <- comp$period == "post_covid"
lc_post <- cp_post & comp$group == "low_cost"
dom_wizz <- max.col(theta_wizz, ties.method = "first")
ip_detail <- tibble(topic = seq_len(K), label = labels,
  importance = topic_drivers$importance, coef = topic_drivers$coef,
  wizz_share = colMeans(theta_wizz[wz_post, ]),
  competitor_share = colMeans(theta_comp[cp_post, ]),
  low_cost_share = colMeans(theta_comp[lc_post, ]),
  network_share = colMeans(theta_comp[cp_post & comp$group == "network", ]),
  wizz_share_pre = colMeans(theta_wizz[!wz_post, ]),
  wizz_share_cov_prior = colMeans(theta_wizz_cov[wz_post, ]),
  gap_p_value = sapply(seq_len(K), function(k)
    t.test(theta_wizz[wz_post, k], theta_comp[cp_post, k])$p.value),
  wizz_mean_rating_when_topic = sapply(seq_len(K), function(k)
    mean(wizz$overall_rating[wz_post & dom_wizz == k])),
  n_wizz_dominant = sapply(seq_len(K), function(k) sum(wz_post & dom_wizz == k)),
  wizz_mean_rating_when_topic_all_periods = sapply(seq_len(K), function(k)
    mean(wizz$overall_rating[dom_wizz == k]))) %>%
  mutate(gap = wizz_share - competitor_share,
         gap_vs_low_cost = wizz_share - low_cost_share,
         gap_cov_prior = wizz_share_cov_prior - competitor_share,
         # indicative contribution to the rating gap: gap (in 10% points) x coef
         rating_contribution = gap * 10 * coef)
ip_detail$wizz_mean_rating_when_topic[ip_detail$n_wizz_dominant == 0] <- NA
importance_performance <- ip_detail %>%
  dplyr::select(topic, label, importance, wizz_share, competitor_share, gap,
         wizz_mean_rating_when_topic) %>%
  mutate(across(c(wizz_share, competitor_share, gap, wizz_mean_rating_when_topic),
                ~ round(.x, 4)))
write_csv(importance_performance, file.path(out_dir, "importance_performance.csv"))
write_csv(ip_detail %>% mutate(across(where(is.double), ~ signif(.x, 4))),
          file.path(out_dir, "importance_performance_detail.csv"))

key <- tibble(
  metric = c("n_competitor_docs", "n_competitor_post", "n_wizz_docs", "n_wizz_post",
             "wizz_mean_rating_post", "competitor_mean_rating_post",
             "low_cost_mean_rating_post", "wizz_share_satisfied_post",
             "competitor_share_satisfied_post", "sum_rating_contribution",
             "vocab_size", "n_bigrams", "K"),
  value = c(nrow(comp), sum(cp_post), nrow(wizz), sum(wz_post),
            mean(wizz$overall_rating[wz_post]), mean(comp$overall_rating[cp_post]),
            mean(comp$overall_rating[lc_post]),
            mean(wizz$overall_rating[wz_post] >= 7), mean(comp$overall_rating[cp_post] >= 7),
            sum(ip_detail$rating_contribution), length(fit$vocab), nrow(bg), K))
write_csv(key %>% mutate(value = signif(value, 6)), file.path(out_dir, "key_numbers.csv"))

# Differences in drivers between low-cost and network (z test on the difference)
dl <- drv_sens %>% filter(model == "low_cost_only"); dn <- drv_sens %>% filter(model == "network_only")
write_csv(tibble(topic = seq_len(K), label = labels, coef_low_cost = dl$coef,
                 coef_network = dn$coef, diff = round(dl$coef - dn$coef, 4),
                 z = round((dl$coef - dn$coef) / sqrt(dl$se^2 + dn$se^2), 2),
                 p_value = signif(2 * pnorm(-abs((dl$coef - dn$coef) / sqrt(dl$se^2 + dn$se^2))), 3)),
          file.path(out_dir, "topic_drivers_low_cost_vs_network.csv"))

# Controllable or sector-wide drivers: mentions of causes in post-Covid
# reviews (phrase search, indicative, on the raw text).
cause_patterns <- c(
  sectoriel_greve_controle_aerien = "strike|air traffic|\\batc\\b|eurocontrol",
  sectoriel_meteo = "weather|storm|\\bfog\\b|\\bsnow|thunder|\\bwind\\b",
  sectoriel_aeroport_securite_files = "security (queue|line|check)|passport control|airport (was )?(chaos|chaotic|congest|overcrowd)|staff shortage",
  propre_technique_avion = "technical|mechanical|maintenance|aircraft change|plane change|broken down",
  propre_annulation_compagnie = "cancel+ed|cancel+ation",
  propre_remboursement_compensation = "refund|compensation|\\beu ?261|voucher",
  propre_frais_bagages = "\\bfee\\b|\\bfees\\b|charged|extra charge|pay (for|extra)",
  propre_service_client_injoignable = "customer serv[a-z]* .{0,40}(no answer|unreachable|impossible|never (answer|respond|repl))|chat ?bot|no response|never (heard|received a reply|replied)")
all_post <- bind_rows(comp %>% filter(period == "post_covid") %>% mutate(g = as.character(group)),
                      wizz %>% filter(period == "post_covid") %>% mutate(g = "focal"))
causes <- bind_rows(lapply(names(cause_patterns), function(nm) {
  hit <- grepl(cause_patterns[[nm]], tolower(paste(all_post$title, all_post$body)), perl = TRUE)
  all_post %>% mutate(hit = hit) %>% group_by(group = g) %>%
    summarise(share_mentioning = mean(hit), n_mentioning = sum(hit), n = n(),
              mean_rating_if_mention = mean(overall_rating[hit]), .groups = "drop") %>%
    mutate(cause = nm)
})) %>% dplyr::select(cause, group, share_mentioning, n_mentioning, n, mean_rating_if_mention) %>%
  mutate(across(c(share_mentioning, mean_rating_if_mention), ~ round(.x, 4)))
write_csv(causes, file.path(out_dir, "cause_mentions_post_covid.csv"))

# -----------------------------------------------------------------------------
# 12. Figures
# -----------------------------------------------------------------------------
short_lab <- sprintf("T%d %s", seq_len(K), labels)
lab_levels <- short_lab

# Top terms by topic
tt <- bind_rows(lapply(seq_len(K), function(k) {
  o <- order(beta_stm[k, ], decreasing = TRUE)[1:8]
  tibble(topic = k, term = fit$vocab[o], prob = beta_stm[k, o])
})) %>% mutate(panel = factor(short_lab[topic], levels = lab_levels),
               term_ord = paste(term, topic, sep = "___"))
tt$term_ord <- factor(tt$term_ord, levels = rev(tt$term_ord))
p <- ggplot(tt, aes(100 * prob, term_ord)) +
  geom_col(fill = "#2A6F97", width = 0.75) +
  facet_wrap(~ panel, scales = "free", ncol = 5,
             labeller = labeller(panel = label_wrap_gen(24))) +
  scale_y_discrete(labels = function(x) sub("___.*$", "", x)) +
  scale_x_continuous(breaks = scales::breaks_pretty(3)) +
  labs(title = "Most probable terms by topic (STM, stems)",
       subtitle = sprintf("STM model, K = %d, competitors' Economy reviews; stemmed terms, bigrams joined by _", K),
       x = "Term probability within the topic (%)", y = NULL) +
  theme_slide + theme(strip.text = element_text(face = "bold", size = 10.5),
                      axis.text.y = element_text(size = 10), axis.text.x = element_text(size = 8))
save_fig(p, "fig02_top_terms.png")

# Shares by airline (post-Covid): heatmap
air_order <- shares_airline %>% filter(period == "post_covid") %>%
  distinct(airline, group) %>% arrange(factor(group, levels = c("focal", "low_cost", "network")), airline)
hm <- shares_airline %>% filter(period == "post_covid") %>%
  mutate(airline_lab = sprintf("%s (n=%d)", airline, n),
         topic_lab = factor(short_lab[topic], levels = lab_levels))
hm$airline_lab <- factor(hm$airline_lab,
  levels = rev(unique(hm$airline_lab[order(match(hm$airline, air_order$airline))])))
p <- ggplot(hm, aes(topic_lab, airline_lab, fill = share)) +
  geom_tile(colour = "white") +
  geom_text(aes(label = sprintf("%.0f", 100 * share)), size = 3.6) +
  scale_fill_gradient(low = "white", high = "#2A6F97", labels = scales::percent) +
  scale_x_discrete(labels = function(x) stringr::str_wrap(x, 14)) +
  labs(title = "Topic shares by airline, post-Covid reviews (in %)",
       subtitle = "Mean of topic proportions per review; Wizz Air projected onto the competitors' model",
       x = NULL, y = NULL, fill = "Share") +
  theme_slide + theme(axis.text.x = element_text(size = 9.5), legend.position = "right",
                      panel.grid = element_blank())
save_fig(p, "fig03_topic_shares_airline_post.png")

# Shares by group (post-Covid)
sg <- shares_group %>% filter(period == "post_covid") %>%
  mutate(topic_lab = factor(short_lab[topic], levels = rev(lab_levels)),
         grp = factor(lab_group[group], levels = lab_group))
ng <- sg %>% distinct(group, n)
p <- ggplot(sg, aes(share, topic_lab, fill = grp)) +
  geom_col(position = position_dodge(width = 0.8), width = 0.75) +
  scale_fill_manual(values = setNames(pal_group, lab_group)) +
  scale_x_continuous(labels = scales::percent) +
  labs(title = "Topic shares by airline group, post-Covid reviews",
       subtitle = sprintf("n: Wizz Air %s, low-cost %s, network %s reviews",
                          format(ng$n[ng$group == "focal"], big.mark = ","), format(ng$n[ng$group == "low_cost"], big.mark = ","),
                          format(ng$n[ng$group == "network"], big.mark = ",")),
       x = "Mean topic share in reviews", y = NULL, fill = NULL) +
  theme_slide
save_fig(p, "fig04_topic_shares_group_post.png")

# Satisfied vs dissatisfied (competitors, post-Covid)
ss <- shares_sat %>% filter(period == "post_covid", sat != "Neutral (5 and 6)") %>%
  mutate(topic_lab = factor(short_lab[topic], levels = rev(lab_levels)))
nss <- ss %>% distinct(sat, n)
p <- ggplot(ss, aes(share, topic_lab, fill = sat)) +
  geom_col(position = position_dodge(width = 0.8), width = 0.75) +
  scale_fill_manual(values = c("Satisfied (7 to 10)" = "#2A6F97", "Dissatisfied (1 to 4)" = "#C0504D")) +
  scale_x_continuous(labels = scales::percent) +
  labs(title = "What do satisfied and dissatisfied customers talk about? Competitors, post-Covid",
       subtitle = sprintf("Satisfied: %s reviews; dissatisfied: %s reviews",
                          format(nss$n[grepl("^Sat", nss$sat)], big.mark = ","), format(nss$n[grepl("^Dis", nss$sat)], big.mark = ",")),
       x = "Mean topic share in reviews", y = NULL, fill = NULL) +
  theme_slide
save_fig(p, "fig05_topic_shares_satisfaction_post.png")

# Drivers: coefficients with 95% CI
dr <- drv_main %>% mutate(lo = coef - 1.96 * se, hi = coef + 1.96 * se,
                          topic_lab = reorder(short_lab[topic], coef),
                          sign = ifelse(coef > 0, "Associated with a higher rating",
                                        "Associated with a lower rating"))
p <- ggplot(dr, aes(coef, topic_lab, colour = sign)) +
  geom_vline(xintercept = 0, colour = "grey50") +
  geom_errorbar(aes(xmin = lo, xmax = hi), width = 0.25, linewidth = 0.9, orientation = "y") +
  geom_point(size = 3.5) +
  geom_text(aes(label = sprintf("%+.2f", coef)), vjust = -0.9, size = 4, show.legend = FALSE) +
  scale_colour_manual(values = c("Associated with a higher rating" = "#2A6F97",
                                 "Associated with a lower rating" = "#C0504D")) +
  labs(title = "Drivers of the overall rating: regression on topic proportions",
       subtitle = sprintf("Competitors, Economy, %s reviews, R² = %.2f\nEffect associated with +10 points of topic share (relative to the average mix), HC3 robust 95%% CI",
                          format(drv_main$n[1], big.mark = ","), drv_main$r2[1]),
       x = "Associated change in the overall rating (scale 1 to 10)", y = NULL, colour = NULL) +
  theme_slide
save_fig(p, "fig06_topic_drivers.png")

# Wizz Air importance-performance matrix
ipp <- ip_detail %>% mutate(code = sprintf("T%d", topic),
  quad = case_when(gap > 0 & coef < 0 ~ "Unfavourable: more present at Wizz Air and negative",
                   gap < 0 & coef > 0 ~ "Unfavourable: less present at Wizz Air and positive",
                   TRUE ~ "Favourable or neutral"))
key_txt <- paste(sprintf("T%d %s", seq_len(K), labels), collapse = "\n")
p <- ggplot(ipp, aes(importance, 100 * gap)) +
  geom_hline(yintercept = 0, colour = "grey50") +
  geom_point(aes(colour = quad, size = 100 * wizz_share), alpha = 0.9) +
  geom_text(aes(label = code), size = 5, fontface = "bold", hjust = -0.5, vjust = -0.4) +
  annotate("label", x = 1.1, y = max(100 * ipp$gap), label = key_txt, hjust = 0, vjust = 1,
           size = 3.9, lineheight = 1.05, fill = "grey97") +
  scale_colour_manual(values = c("Unfavourable: more present at Wizz Air and negative" = "#C6007E",
                                 "Unfavourable: less present at Wizz Air and positive" = "#E58BC2",
                                 "Favourable or neutral" = "#2A6F97")) +
  scale_size_continuous(range = c(3, 12)) +
  scale_x_continuous(limits = c(0, 2.05), breaks = seq(0, 1, 0.25)) +
  scale_y_continuous(expand = expansion(mult = 0.12)) +
  guides(colour = guide_legend(ncol = 1, override.aes = list(size = 5))) +
  labs(title = "Importance-performance: Wizz Air versus competitors (post-Covid)",
       subtitle = sprintf("Gap = topic share at Wizz Air (%s reviews) minus at competitors (%s reviews)\nImportance = absolute value of the effect on the rating, normalised from 0 to 1",
                          format(sum(wz_post), big.mark = ","), format(sum(cp_post), big.mark = ",")),
       x = "Topic importance for the overall rating (0 to 1)",
       y = "Share gap, in points (Wizz Air minus competitors)",
       colour = NULL, size = "Share at Wizz Air (%)") +
  theme_slide + theme(legend.position = "bottom", legend.box = "horizontal",
                      legend.text = element_text(size = 11))
save_fig(p, "fig07_importance_performance_wizz.png")

# Sub-ratings vs topics: LMG shares
sd_plot <- subrating_drivers %>% filter(scope %in% c("low_cost_all", "network_all")) %>%
  mutate(sub = gsub("_", " ", sub("^sub_", "", subrating)),
         grp = ifelse(scope == "low_cost_all", "Low-cost", "Network carriers"))
p <- ggplot(sd_plot, aes(lmg_share, reorder(sub, lmg_share), fill = grp)) +
  geom_col(position = position_dodge(width = 0.8), width = 0.75) +
  geom_text(aes(label = sprintf("%.0f%%", 100 * lmg_share)),
            position = position_dodge(width = 0.8), hjust = -0.15, size = 4) +
  scale_fill_manual(values = c("Low-cost" = "#2A6F97", "Network carriers" = "#8A8F98")) +
  scale_x_continuous(labels = scales::percent, expand = expansion(mult = c(0, 0.12))) +
  labs(title = "Drivers on sub-ratings: share of R² (LMG) by sub-rating",
       subtitle = sprintf("Regression of the overall rating on 4 sub-ratings, competitors' Economy reviews; R² low-cost %.2f, network %.2f",
                          sd_plot$r2[sd_plot$grp == "Low-cost"][1], sd_plot$r2[sd_plot$grp == "Network carriers"][1]),
       x = "Share of explained R² (LMG)", y = NULL, fill = NULL) +
  theme_slide
save_fig(p, "fig08_subrating_drivers_lmg.png")

msg("Done. Files in", out_dir)
writeLines(capture.output(sessionInfo()), file.path(out_dir, "sessionInfo.txt"))
