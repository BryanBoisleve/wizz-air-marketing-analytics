# Génère de fausses données au format des contrats, pour tester le dashboard.
# Usage (depuis la racine du projet) : Rscript tests/make_fake_data.R
# Sortie : tests/fake/data/clean/reviews.csv et tests/fake/outputs/...
# Puis : WIZZ_DATA_ROOT=tests/fake Rscript -e 'shiny::runApp("app")'
set.seed(42)
out <- file.path("tests", "fake")
dir.create(file.path(out, "data", "clean"), recursive = TRUE, showWarnings = FALSE)
for (d in c("positioning", "topics", "clean")) dir.create(file.path(out, "outputs", d), recursive = TRUE, showWarnings = FALSE)

air <- read.csv("config/airlines.csv", stringsAsFactors = FALSE)
subs <- c("sub_seat_comfort", "sub_cabin_staff_service", "sub_ground_service", "sub_value_for_money",
          "sub_food_beverages", "sub_inflight_entertainment", "sub_wifi_connectivity")
n_by <- ifelse(air$airline == "Wizz Air", 160, round(runif(nrow(air), 70, 110)))
base <- c("Wizz Air" = 5.0, Ryanair = 4.6, easyJet = 6.4, Vueling = 4.9, Volotea = 5.2, Norwegian = 5.8, Jet2 = 7.4,
          "LOT Polish Airlines" = 6.2, Lufthansa = 6.6, "British Airways" = 6.3, "Austrian Airlines" = 6.8,
          "Turkish Airlines" = 7.0, "Air France" = 5.9)

K <- 6
tlab <- c("Retards et annulations", "Personnel et service", "Bagages et frais supplémentaires",
          "Confort du siège", "Enregistrement et aéroport", "Rapport qualité-prix")
beta <- c(-3.2, 2.4, -2.6, 1.0, -1.4, 2.0)
bank <- list(
  c("Le vol a eu trois heures de retard sans explication.", "Annulation de dernière minute, remboursement lent.", "Nous avons attendu longtemps à la porte d'embarquement."),
  c("L'équipage était aimable et attentionné.", "Personnel de cabine souriant et efficace.", "Le service à bord était impeccable."),
  c("Frais de bagage cabine très élevés et mal annoncés.", "Mon bagage est arrivé avec deux jours de retard.", "Supplément surprise au comptoir."),
  c("Siège étroit, peu d'espace pour les jambes.", "Fauteuil confortable pour un vol court.", "Pas de place pour les genoux."),
  c("Enregistrement chaotique et longue file à l'aéroport.", "Contrôle de sécurité très lent.", "Porte changée trois fois."),
  c("Très bon prix pour ce que l'on obtient.", "Rapport qualité-prix correct.", "Billet pas cher mais les extras coûtent cher."))

rows <- list(); dt <- list(); id <- 0
for (i in seq_len(nrow(air))) {
  n <- n_by[i]; a <- air$airline[i]; g <- air$group[i]
  alpha <- rep(1, K); if (g != "network") alpha[c(3, 6)] <- 1.8
  if (a == "Wizz Air") alpha[c(1, 3)] <- 2.2
  props <- matrix(rgamma(n * K, shape = rep(alpha, each = n)), n, K)
  props <- props / rowSums(props)
  pre <- runif(n) < 0.35
  d <- as.Date(ifelse(pre, as.Date("2016-01-01") + sample(0:2007, n, TRUE), as.Date("2021-07-01") + sample(0:622, n, TRUE)), origin = "1970-01-01")
  shift <- ifelse(pre, 0.8, -0.2)
  r <- base[[a]] + shift + as.vector(props %*% beta) - sum(beta) / K + rnorm(n, 0, 1.4)
  r <- pmin(10, pmax(1, round(r)))
  sm <- sapply(subs, function(s) pmin(5, pmax(1, round(1 + 4 * (r - 1) / 9 + rnorm(n, 0, 0.8)))))
  na_p <- if (g %in% c("low_cost", "focal")) c(0.1, 0.1, 0.12, 0.1, 0.6, 0.93, 0.97) else c(0.05, 0.05, 0.08, 0.06, 0.1, 0.2, 0.45)
  for (j in seq_along(subs)) sm[runif(n) < na_p[j], j] <- NA
  txt <- sapply(seq_len(n), function(k) paste(sapply(sample(K, 3, TRUE, prob = props[k, ]), function(t) sample(bank[[t]], 1)), collapse = " "))
  ids <- sprintf("r%05d", id + seq_len(n)); id <- id + n
  rows[[i]] <- data.frame(review_id = ids, airline = a, group = g, cabin = "Economy", review_date = d,
    date_source = sample(c("date_flown", "published"), n, TRUE, c(.7, .3)),
    period = ifelse(d >= as.Date("2021-07-01"), "post_covid", "pre_covid"),
    title = paste("Vol", sample(c("correct", "décevant", "agréable", "chaotique"), n, TRUE)), text = txt,
    overall_rating = r, sm, route = paste(sample(c("London", "Warsaw", "Budapest", "Paris", "Rome"), n, TRUE), "to", sample(c("Vienna", "Madrid", "Berlin", "Athens"), n, TRUE)),
    aircraft = sample(c("A320", "A321", "B737"), n, TRUE), traveller_type = sample(c("Solo", "Couple", "Family", "Business"), n, TRUE),
    recommended = r >= 6, verified = runif(n) < 0.6, stringsAsFactors = FALSE)
  dt[[i]] <- data.frame(review_id = ids, airline = a, group = g, period = rows[[i]]$period, overall_rating = r,
                        setNames(as.data.frame(props), paste0("topic_", seq_len(K))), is_focal = a == "Wizz Air")
}
rev <- do.call(rbind, rows); doc <- do.call(rbind, dt)
write.csv(rev, file.path(out, "data/clean/reviews.csv"), row.names = FALSE, na = "NA", fileEncoding = "UTF-8")

# outputs/clean
cnt <- as.data.frame(table(airline = rev$airline, period = rev$period)); names(cnt)[3] <- "n"
write.csv(cnt, file.path(out, "outputs/clean/counts.csv"), row.names = FALSE)
write.csv(data.frame(column = c(subs, "review_date"), n_missing = colSums(is.na(rev[c(subs, "review_date")]))),
          file.path(out, "outputs/clean/missing.csv"), row.names = FALSE)

# outputs/positioning
sm_all <- list(); pcs <- list(); lds <- list()
for (p in c("all", "pre_covid", "post_covid")) {
  x <- if (p == "all") rev else rev[rev$period == p, ]
  m <- aggregate(x[subs], list(airline = x$airline, group = x$group), mean, na.rm = TRUE)
  n <- aggregate(x[subs], list(airline = x$airline), function(v) sum(!is.na(v)))
  long <- do.call(rbind, lapply(subs, function(s) data.frame(airline = m$airline, group = m$group, period = p, subrating = s,
            mean = m[[s]], n = n[[s]][match(m$airline, n$airline)])))
  sm_all[[p]] <- long
  mat <- as.matrix(m[subs]); mat[is.nan(mat)] <- NA
  for (j in seq_len(ncol(mat))) mat[is.na(mat[, j]), j] <- mean(mat[, j], na.rm = TRUE)
  for (meth in c("pca_relative", "means")) {
    z <- if (meth == "pca_relative") sweep(mat, 2, colMeans(mat)) / mean(apply(mat, 2, sd)) else mat
    pc <- prcomp(z, scale. = meth == "means")
    pcs[[paste(p, meth)]] <- data.frame(airline = m$airline, group = m$group, period = p, method = meth, x = pc$x[, 1], y = pc$x[, 2])
    lds[[paste(p, meth)]] <- data.frame(variable = subs, period = p, method = meth, pc1 = pc$rotation[, 1], pc2 = pc$rotation[, 2])
  }
}
write.csv(do.call(rbind, sm_all), file.path(out, "outputs/positioning/subrating_means.csv"), row.names = FALSE)
write.csv(do.call(rbind, pcs), file.path(out, "outputs/positioning/pca_scores.csv"), row.names = FALSE)
write.csv(do.call(rbind, lds), file.path(out, "outputs/positioning/pca_loadings.csv"), row.names = FALSE)

# outputs/topics
tc <- paste0("topic_", seq_len(K))
write.csv(data.frame(topic = seq_len(K), label = tlab,
  top_terms = c("retard, annulation, attente", "équipage, aimable, service", "bagage, frais, supplément", "siège, espace, jambes", "enregistrement, file, sécurité", "prix, valeur, billet")),
  file.path(out, "outputs/topics/topic_labels.csv"), row.names = FALSE, fileEncoding = "UTF-8")
write.csv(doc, file.path(out, "outputs/topics/doc_topics.csv"), row.names = FALSE)
coef <- beta - mean(beta); se <- runif(K, 0.3, 0.9)
write.csv(data.frame(topic = seq_len(K), label = tlab, coef = coef, se = se, p_value = 2 * pnorm(-abs(coef / se)),
                     importance = abs(coef) / max(abs(coef))), file.path(out, "outputs/topics/topic_drivers.csv"), row.names = FALSE, fileEncoding = "UTF-8")
wz <- doc$is_focal; dom <- max.col(doc[tc])
ip <- do.call(rbind, lapply(seq_len(K), function(k) {
  ws <- mean(doc[[tc[k]]][wz]); cs <- mean(doc[[tc[k]]][!wz])
  data.frame(topic = k, label = tlab[k], importance = abs(coef[k]) / max(abs(coef)), wizz_share = ws, competitor_share = cs,
             gap = ws - cs, wizz_mean_rating_when_topic = mean(doc$overall_rating[wz & dom == k]))
}))
write.csv(ip, file.path(out, "outputs/topics/importance_performance.csv"), row.names = FALSE, fileEncoding = "UTF-8")
ex <- do.call(rbind, lapply(seq_len(K), function(k) {
  idx <- order(-doc[[tc[k]]])[1:8]
  data.frame(topic = k, review_id = doc$review_id[idx], airline = doc$airline[idx], overall_rating = doc$overall_rating[idx],
             excerpt = substr(rev$text[match(doc$review_id[idx], rev$review_id)], 1, 200))
}))
write.csv(ex, file.path(out, "outputs/topics/topic_examples.csv"), row.names = FALSE, fileEncoding = "UTF-8")
cat("Fausses données écrites dans", out, ":", nrow(rev), "avis\n")
