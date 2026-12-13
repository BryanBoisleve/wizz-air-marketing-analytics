# 03_positioning.R : positioning map (Economy reviews only)
# Run from the project root: Rscript R/03_positioning.R
# Outputs: outputs/positioning/ (CSV, PNG figures at 200 dpi, READING.md)

suppressPackageStartupMessages({
  library(tidyverse)
})
set.seed(42)

out_dir <- "outputs/positioning"
fig_dir <- file.path(out_dir, "figures")
dir.create(fig_dir, recursive = TRUE, showWarnings = FALSE)

# ---------------------------------------------------------------- parameters
COL_GROUP <- c(focal = "#C6007E", low_cost = "#2A6F97", network = "#8A8F98")
LAB_GROUP <- c(focal = "Wizz Air", low_cost = "Low-cost", network = "Network carriers")
FOCAL <- "Wizz Air"
MAP_VARS <- c("sub_seat_comfort", "sub_cabin_staff_service",
              "sub_ground_service", "sub_value_for_money")
MAP_VARS_FOOD <- c(MAP_VARS, "sub_food_and_beverages")
MEANS_X <- "sub_value_for_money"      # simple-means map: x axis
MEANS_Y <- "sub_cabin_staff_service"  # simple-means map: y axis
MIN_CELL <- 10     # minimum n of a sub-rating per airline and period to enter a map
SMALL_N <- 50      # "small n" threshold (post-Covid reviews)
N_NEAREST <- 3     # number of nearest competitors highlighted
PERIODS <- c("all", "pre_covid", "post_covid")

short <- function(x) sub("^sub_", "", x)
f2 <- function(x) formatC(x, format = "f", digits = 2)
f1 <- function(x) formatC(x, format = "f", digits = 1)
pct <- function(x) paste0(formatC(100 * x, format = "f", digits = 1), "%")
fmt_n <- function(x) formatC(x, format = "d", big.mark = ",")
ordinal <- function(k) paste0(k, ifelse(k %% 100 %in% 11:13, "th", c("th","st","nd","rd","th","th","th","th","th","th")[k %% 10 + 1]))

# ---------------------------------------------------------------- data
rv <- read_csv("data/clean/reviews.csv", show_col_types = FALSE)
sub_cols <- grep("^sub_", names(rv), value = TRUE)
stopifnot(all(MAP_VARS_FOOD %in% sub_cols))

econ <- rv |>
  filter(cabin == "Economy", !is.na(period), !is.na(overall_rating)) |>
  mutate(period = as.character(period))
grp_of <- econ |> distinct(airline, group)

dat_for <- function(p) if (p == "all") econ else filter(econ, period == p)

# ---------------------------------------------------------------- 1. usable counts
counts_usable <- bind_rows(lapply(PERIODS, function(p) {
  dat_for(p) |>
    group_by(airline, group) |>
    summarise(
      n_reviews = n(),
      n_all_map_subratings = sum(if_all(all_of(MAP_VARS), ~ !is.na(.x))),
      n_with_any_subrating = sum(if_any(all_of(sub_cols), ~ !is.na(.x))),
      .groups = "drop") |>
    mutate(period = p, small_n = (n_reviews < SMALL_N))
})) |>
  select(airline, group, period, everything()) |>
  arrange(factor(period, PERIODS), desc(n_reviews))
write_csv(counts_usable, file.path(out_dir, "counts_usable.csv"))

# ---------------------------------------------------------------- 2. satisfaction descriptives
shares_of <- function(d) {
  d |> summarise(
    n = n(),
    mean_rating = mean(overall_rating),
    share_satisfied = mean(overall_rating >= 7),
    share_neutral = mean(overall_rating > 4 & overall_rating < 7),
    share_dissatisfied = mean(overall_rating <= 4))
}
satisfaction_shares <- bind_rows(lapply(PERIODS, function(p)
  dat_for(p) |> group_by(airline, group) |> shares_of() |> ungroup() |> mutate(period = p))) |>
  select(airline, group, period, n, mean_rating, starts_with("share_")) |>
  arrange(factor(period, PERIODS), desc(mean_rating))
write_csv(satisfaction_shares, file.path(out_dir, "satisfaction_shares.csv"))

# addition: same table aggregated by group (pooled reviews)
satisfaction_groups <- bind_rows(lapply(PERIODS, function(p)
  dat_for(p) |> group_by(group) |> shares_of() |> mutate(period = p))) |>
  select(group, period, n, mean_rating, starts_with("share_"))
write_csv(satisfaction_groups, file.path(out_dir, "satisfaction_shares_groups.csv"))

# ---------------------------------------------------------------- 3. sub-rating means
subrating_means <- bind_rows(lapply(PERIODS, function(p) {
  dat_for(p) |>
    pivot_longer(all_of(sub_cols), names_to = "subrating", values_to = "val") |>
    filter(!is.na(val)) |>
    group_by(airline, group, subrating) |>
    summarise(mean = mean(val), n = n(), .groups = "drop") |>
    mutate(period = p, subrating = short(subrating))
})) |>
  select(airline, group, period, subrating, mean, n) |>
  arrange(factor(period, PERIODS), airline, subrating)
write_csv(subrating_means, file.path(out_dir, "subrating_means.csv"))

# ---------------------------------------------------------------- 4. ACP
# airline means (n >= MIN_CELL per sub-rating) and pooled market (all reviews of the period)
air_means <- function(p, vars) {
  d <- dat_for(p)
  m <- d |>
    group_by(airline, group) |>
    summarise(across(all_of(vars), list(m = ~ mean(.x, na.rm = TRUE), n = ~ sum(!is.na(.x)))),
              .groups = "drop")
  mat <- sapply(vars, function(v) ifelse(m[[paste0(v, "_n")]] >= MIN_CELL, m[[paste0(v, "_m")]], NA))
  rownames(mat) <- m$airline
  list(mat = mat, groups = m$group, market = sapply(vars, function(v) mean(d[[v]], na.rm = TRUE)))
}
# gap to the market mean (current period)
relative <- function(am) {
  rel <- sweep(am$mat, 2, am$market, "-")
  rel[complete.cases(rel), , drop = FALSE]
}
# fixed sign: value_for_money > 0 on PC1, cabin_staff_service > 0 on PC2
fix_signs <- function(pc) {
  r <- pc$rotation
  if (r["sub_value_for_money", 1] < 0) { pc$rotation[, 1] <- -r[, 1]; pc$x[, 1] <- -pc$x[, 1] }
  if (r["sub_cabin_staff_service", 2] < 0) { pc$rotation[, 2] <- -r[, 2]; pc$x[, 2] <- -pc$x[, 2] }
  pc
}
fit_pca <- function(rel) fix_signs(prcomp(rel, center = TRUE, scale. = TRUE))
# projection of points into an existing PCA space (centering and scaling of the fit)
project <- function(pc, rel) {
  z <- scale(rel[, rownames(pc$rotation), drop = FALSE], center = pc$center, scale = pc$scale)
  z %*% pc$rotation
}
scores_tbl <- function(sc, period, method) {
  tibble(airline = rownames(sc), x = sc[, 1], y = sc[, 2]) |>
    left_join(grp_of, by = "airline") |>
    transmute(airline, group, period = period, method = method, x, y)
}
loadings_tbl <- function(pc, period, method) {
  tibble(variable = short(rownames(pc$rotation)), period = period, method = method,
         pc1 = pc$rotation[, 1], pc2 = pc$rotation[, 2])
}

run_pca_set <- function(vars, method_label) {
  am <- setNames(lapply(PERIODS, air_means, vars = vars), PERIODS)
  rel <- lapply(am, relative)
  pc_all <- fit_pca(rel$all)
  pc_pre <- fit_pca(rel$pre_covid)
  pc_post <- fit_pca(rel$post_covid)            # own post-Covid fit (post-Covid map)
  list(
    am = am, rel = rel, pc_all = pc_all, pc_pre = pc_pre, pc_post = pc_post,
    scores = bind_rows(
      scores_tbl(pc_all$x, "all", method_label),
      scores_tbl(pc_pre$x, "pre_covid", method_label),
      # post-Covid projected into the pre-Covid space (comparable to pre-Covid positions)
      scores_tbl(project(pc_pre, rel$post_covid), "post_covid", method_label)),
    scores_postfit = scores_tbl(pc_post$x, "post_covid", method_label),
    loadings = bind_rows(
      loadings_tbl(pc_all, "all", method_label),
      loadings_tbl(pc_pre, "pre_covid", method_label),
      loadings_tbl(pc_pre, "post_covid", method_label)),
    loadings_postfit = loadings_tbl(pc_post, "post_covid", method_label),
    variance = bind_rows(
      tibble(fit = "all", pc = paste0("PC", seq_along(pc_all$sdev)), prop_var = pc_all$sdev^2 / sum(pc_all$sdev^2)),
      tibble(fit = "pre_covid", pc = paste0("PC", seq_along(pc_pre$sdev)), prop_var = pc_pre$sdev^2 / sum(pc_pre$sdev^2)),
      tibble(fit = "post_covid_own", pc = paste0("PC", seq_along(pc_post$sdev)), prop_var = pc_post$sdev^2 / sum(pc_post$sdev^2))))
}
P <- run_pca_set(MAP_VARS, "pca_relative")
PF <- run_pca_set(MAP_VARS_FOOD, "pca_relative")   # sensitivity test with food_and_beverages

# simple means: two raw sub-ratings (x = value_for_money, y = cabin_staff_service)
means_scores <- bind_rows(lapply(PERIODS, function(p) {
  sm <- subrating_means |> filter(period == p, subrating %in% short(c(MEANS_X, MEANS_Y)), n >= MIN_CELL) |>
    select(airline, group, subrating, mean) |> pivot_wider(names_from = subrating, values_from = mean)
  sm |> drop_na() |> transmute(airline, group, period = p, method = "means",
                               x = .data[[short(MEANS_X)]], y = .data[[short(MEANS_Y)]])
}))
means_loadings <- bind_rows(lapply(PERIODS, function(p) tibble(
  variable = short(c(MEANS_X, MEANS_Y)), period = p, method = "means",
  pc1 = c(1, 0), pc2 = c(0, 1))))

pca_scores <- bind_rows(P$scores, means_scores)
pca_loadings <- bind_rows(P$loadings, means_loadings)
write_csv(pca_scores, file.path(out_dir, "pca_scores.csv"))
write_csv(pca_loadings, file.path(out_dir, "pca_loadings.csv"))
# additional files (outside the contract)
write_csv(P$scores_postfit |> mutate(period = "post_covid_own_fit"), file.path(out_dir, "pca_scores_postcovid_own_fit.csv"))
write_csv(P$loadings_postfit |> mutate(period = "post_covid_own_fit"), file.path(out_dir, "pca_loadings_postcovid_own_fit.csv"))
write_csv(P$variance, file.path(out_dir, "pca_variance.csv"))
write_csv(bind_rows(PF$scores, PF$scores_postfit |> mutate(period = "post_covid_own_fit")),
          file.path(out_dir, "pca_scores_food_sensitivity.csv"))
write_csv(bind_rows(PF$loadings, PF$loadings_postfit |> mutate(period = "post_covid_own_fit")),
          file.path(out_dir, "pca_loadings_food_sensitivity.csv"))

# ---------------------------------------------------------------- 5. figures
library(ggplot2)
base_family <- "Helvetica"
theme_slide <- function() {
  theme_minimal(base_size = 16, base_family = base_family) +
    theme(plot.background = element_rect(fill = "white", colour = NA),
          panel.background = element_rect(fill = "white", colour = NA),
          plot.title = element_text(face = "bold", size = 22, hjust = 0),
          plot.subtitle = element_text(size = 14, colour = "grey30"),
          plot.caption = element_text(size = 11, colour = "grey40", hjust = 0),
          legend.position = "bottom", legend.text = element_text(size = 14),
          legend.title = element_blank(), panel.grid.minor = element_blank())
}
save_fig <- function(p, name) {
  ggsave(file.path(fig_dir, name), p, width = 13.333, height = 7.5, dpi = 200,
         device = ragg::agg_png, bg = "white")
}
grp_scale <- scale_colour_manual(values = COL_GROUP, labels = LAB_GROUP, name = NULL, drop = FALSE)
n_post <- counts_usable |> filter(period == "post_covid") |> select(airline, n_post = n_reviews)
src_note <- "Economy reviews, replica site (March 2023). Post-Covid: flights from July 2021."

ord_group <- c("focal", "low_cost", "network")

# simple label repulsion (no ggrepel): returns shifted positions
spread_labels <- function(df, xr, yr, iters = 300, w = 0.085, h = 0.05) {
  # centred labels (x, y + vertical offset); w, h = half-width and half-height as a fraction of the range
  sx <- diff(xr); sy <- diff(yr)
  lx <- df$x; ly <- df$y + 0.085 * sy
  for (it in seq_len(iters)) {
    for (i in seq_along(lx)) {
      for (j in seq_along(lx)) if (i != j) {
        dx <- (lx[i] - lx[j]) / sx; dy <- (ly[i] - ly[j]) / sy
        if (abs(dx) < 2 * w && abs(dy) < 2 * h) {
          if ((2 * h - abs(dy)) < (2 * w - abs(dx)) * 0.5) {
            s_ <- ifelse(dy == 0, ifelse(i < j, 1, -1), sign(dy))
            ly[i] <- ly[i] + s_ * 0.15 * (2 * h - abs(dy)) * sy
            ly[j] <- ly[j] - s_ * 0.15 * (2 * h - abs(dy)) * sy
          } else {
            s_ <- ifelse(dx == 0, ifelse(i < j, 1, -1), sign(dx))
            lx[i] <- lx[i] + s_ * 0.15 * (2 * w - abs(dx)) * sx
            lx[j] <- lx[j] - s_ * 0.15 * (2 * w - abs(dx)) * sx
          }
        }
      }
      # pull back toward the initial position
      lx[i] <- lx[i] - (lx[i] - df$x[i]) * 0.01
      ly[i] <- ly[i] - (ly[i] - df$y[i] - 0.085 * sy) * 0.01
    }
  }
  df$lx <- lx; df$ly <- ly
  df
}

# 5.1 rating distribution (post-Covid)
post <- econ |> filter(period == "post_covid")
ord_air <- satisfaction_shares |> filter(period == "post_covid") |>
  mutate(g = factor(group, ord_group)) |> arrange(g, desc(mean_rating)) |> pull(airline)
dist_df <- post |> count(airline, group, overall_rating) |>
  group_by(airline) |> mutate(share = n / sum(n)) |> ungroup() |>
  left_join(n_post, by = "airline") |>
  mutate(label = factor(sprintf("%s (n=%d)", airline, n_post),
                        levels = sprintf("%s (n=%d)", ord_air, n_post[match(ord_air, airline)])))
p1 <- ggplot(dist_df, aes(overall_rating, share, fill = group)) +
  geom_col(width = 0.85) +
  facet_wrap(~label, ncol = 5) +
  scale_fill_manual(values = COL_GROUP, labels = LAB_GROUP) +
  scale_x_continuous(breaks = c(1, 5, 10)) +
  scale_y_continuous(labels = scales::label_percent(accuracy = 1)) +
  labs(title = "Distribution of overall ratings, post-Covid",
       subtitle = "Share of reviews by rating from 1 to 10, Economy class; airlines sorted by group, then by mean rating",
       x = "Overall rating", y = "Share of reviews", caption = paste(src_note, "n < 50: read with caution.")) +
  theme_slide() + theme(strip.text = element_text(size = 12, face = "bold"),
                        panel.spacing = unit(0.8, "lines"))
save_fig(p1, "01_rating_distribution_postcovid.png")

# 5.2 satisfied / dissatisfied shares (post-Covid)
sh_post <- satisfaction_shares |> filter(period == "post_covid") |> arrange(share_satisfied)
bar_df <- sh_post |>
  mutate(label = sprintf("%s (n=%d)", airline, n)) |>
  mutate(label = factor(label, levels = label)) |>
  pivot_longer(starts_with("share_"), names_to = "cat", values_to = "share") |>
  mutate(cat = factor(cat, c("share_dissatisfied", "share_neutral", "share_satisfied"),
                      labels = c("Dissatisfied (rating 4 or below)", "Neutral (5 or 6)", "Satisfied (7 or above)")))
lab_cols <- COL_GROUP[sh_post$group]
p2 <- ggplot(bar_df, aes(share, label, fill = cat)) +
  geom_col(width = 0.75) +
  geom_text(aes(label = ifelse(share >= 0.06, paste0(round(100 * share), "%"), "")),
            position = position_stack(vjust = 0.5), colour = "white", size = 4.6, fontface = "bold") +
  scale_fill_manual(values = c("Dissatisfied (rating 4 or below)" = "#B23A48",
                               "Neutral (5 or 6)" = "#C9CDD3",
                               "Satisfied (7 or above)" = "#2E7D5B")) +
  scale_x_continuous(labels = scales::label_percent(accuracy = 1), expand = c(0, 0)) +
  guides(fill = guide_legend(reverse = FALSE)) +
  labs(title = "Satisfied and dissatisfied customers by airline, post-Covid",
       subtitle = "Sorted by share of satisfied; name colour: Wizz Air (magenta), low-cost (blue), network (grey)",
       x = NULL, y = NULL, caption = src_note) +
  theme_slide() +
  theme(axis.text.y = element_text(colour = lab_cols, face = ifelse(sh_post$airline == FOCAL, "bold", "plain"), size = 15),
        panel.grid.major.y = element_blank())
save_fig(p2, "02_satisfied_dissatisfied_shares_postcovid.png")

# 5.3 heatmap airline x sub-ratings (post-Covid)
hm <- subrating_means |> filter(period == "post_covid") |>
  left_join(n_post, by = "airline") |>
  mutate(airline_lab = sprintf("%s (n=%d)", airline, n_post))
lev_air <- sprintf("%s (n=%d)", ord_air, n_post$n_post[match(ord_air, n_post$airline)])
sub_order <- c("seat_comfort", "cabin_staff_service", "ground_service", "value_for_money",
               "food_and_beverages", "inflight_entertainment", "wifi_and_connectivity")
sub_lab <- c(seat_comfort = "Seat\ncomfort", cabin_staff_service = "Cabin\nstaff",
             ground_service = "Ground\nservice", value_for_money = "Value for\nmoney",
             food_and_beverages = "Food and\nbeverages", inflight_entertainment = "Inflight\nentertainment",
             wifi_and_connectivity = "Wifi")
hm <- hm |> mutate(airline_lab = factor(airline_lab, levels = rev(lev_air)),
                   subrating = factor(subrating, sub_order, sub_lab[sub_order]),
                   low_n = n < 20)
p3 <- ggplot(hm, aes(subrating, airline_lab, fill = mean, alpha = !low_n)) +
  geom_tile(colour = "white", linewidth = 0.8) +
  geom_text(aes(label = sprintf("%.1f\n(n=%d)", mean, n)), size = 3.6, colour = "grey10", lineheight = 0.9) +
  scale_alpha_manual(values = c(`TRUE` = 1, `FALSE` = 0.35), guide = "none") +
  scale_fill_gradient2(low = "#B23A48", mid = "#F4F1EA", high = "#2E7D5B", midpoint = 3, limits = c(1, 5),
                       name = "Mean rating (1 to 5)") +
  scale_x_discrete(position = "top") +
  labs(title = "Mean sub-ratings by airline, post-Covid",
       subtitle = "Mean (1 to 5) and number of ratings; pale cells: fewer than 20 ratings; (n) next to the name = post-Covid reviews",
       x = NULL, y = NULL, caption = src_note) +
  theme_slide() +
  theme(axis.text.y = element_text(colour = COL_GROUP[grp_of$group[match(rev(ord_air), grp_of$airline)]],
                                   face = ifelse(rev(ord_air) == FOCAL, "bold", "plain"), size = 14),
        axis.text.x = element_text(size = 13), legend.key.width = unit(2, "cm"),
        panel.grid = element_blank())
save_fig(p3, "03_subrating_heatmap_postcovid.png")

# 5.4 / 5.5 maps (shared function)
map_plot <- function(sc, title, subtitle, xlab, ylab, load_df = NULL, arrows_scale = 1, caption = src_note) {
  sc <- sc |> left_join(n_post, by = "airline") |> mutate(small = n_post < SMALL_N)
  xr0 <- range(sc$x) + c(-1, 1) * 0.12 * diff(range(sc$x))
  yr0 <- range(sc$y) + c(-1, 1) * 0.12 * diff(range(sc$y))
  lab <- spread_labels(sc, xr0, yr0)
  ext <- function(v, extra = NULL) range(c(v, extra))
  ld_x <- if (!is.null(load_df)) c(load_df$pc1, load_df$pc1 * 1.2) * arrows_scale else NULL
  ld_y <- if (!is.null(load_df)) c(load_df$pc2, load_df$pc2 * 1.2) * arrows_scale else NULL
  xr <- ext(c(lab$x, lab$lx), ld_x) + c(-0.08, 0.08) * diff(xr0)
  yr <- ext(c(lab$y, lab$ly), ld_y) + c(-0.06, 0.06) * diff(yr0)
  p <- ggplot(lab, aes(x, y))
  if (!is.null(load_df)) p <- p + geom_hline(yintercept = 0, colour = "grey85") + geom_vline(xintercept = 0, colour = "grey85")
  if (!is.null(load_df)) {
    ld <- load_df |> mutate(vx = pc1 * arrows_scale, vy = pc2 * arrows_scale)
    p <- p + geom_segment(data = ld, aes(x = 0, y = 0, xend = vx, yend = vy), inherit.aes = FALSE,
                          colour = "grey60", linewidth = 0.5, arrow = arrow(length = unit(0.18, "cm"))) +
      geom_text(data = ld, aes(vx * 1.1, vy * 1.1, label = variable), inherit.aes = FALSE,
                colour = "grey40", size = 4.2, fontface = "italic")
  }
  p +
    geom_point(aes(colour = group, shape = small, size = group == "focal"), stroke = 1.6) +
    geom_text(aes(lx, ly, label = ifelse(small, paste0(airline, "*"), airline), colour = group,
                  fontface = ifelse(group == "focal", "bold", "plain")), size = 5.2, vjust = 0.5, show.legend = FALSE) +
    scale_shape_manual(values = c(`FALSE` = 16, `TRUE` = 1), guide = "none") +
    scale_size_manual(values = c(`FALSE` = 4, `TRUE` = 6), guide = "none") +
    grp_scale +
    coord_cartesian(xlim = xr, ylim = yr) +
    labs(title = title, subtitle = subtitle, x = xlab, y = ylab,
         caption = paste(caption, "* hollow circle: fewer than 50 post-Covid reviews.")) +
    theme_slide()
}

# relative PCA map, post-Covid (PCA fitted on post-Covid means)
var_post <- P$variance |> filter(fit == "post_covid_own")
vp <- function(pc) pct(var_post$prop_var[var_post$pc == pc])
sc_post_own <- P$scores_postfit
p4 <- map_plot(sc_post_own,
               "Market map: relative PCA, post-Covid",
               "PCA on the gaps to the market mean of 4 sub-ratings (comfort, staff, ground service, price)",
               sprintf("Axis 1 (%s of variance)", vp("PC1")), sprintf("Axis 2 (%s of variance)", vp("PC2")),
               load_df = P$loadings_postfit, arrows_scale = 2.2)
save_fig(p4, "04_relative_pca_map_postcovid.png")

# simple-means map, post-Covid
sc_means_post <- means_scores |> filter(period == "post_covid")
p5 <- map_plot(sc_means_post,
               "Market map: simple means, post-Covid",
               "Mean value-for-money rating (x axis) and cabin staff rating (y axis), scale 1 to 5",
               "Value for money (mean, 1 to 5)", "Cabin staff (mean, 1 to 5)")
save_fig(p5, "05_means_map_postcovid.png")

# 5.6 pre/post map with arrows (pre-Covid PCA space)
sc_pre <- P$scores |> filter(period == "pre_covid")
sc_postproj <- P$scores |> filter(period == "post_covid")
dist_to_focal <- function(sc) {
  f <- sc |> filter(airline == FOCAL)
  sc |> filter(airline != FOCAL) |>
    mutate(dist = sqrt((x - f$x)^2 + (y - f$y)^2)) |> arrange(dist)
}
near_proj <- dist_to_focal(sc_postproj)
focus <- c(FOCAL, head(near_proj$airline, N_NEAREST))
arr <- inner_join(sc_pre |> select(airline, group, x0 = x, y0 = y),
                  sc_postproj |> select(airline, x1 = x, y1 = y), by = "airline") |>
  filter(airline %in% focus)
others <- sc_postproj |> filter(!airline %in% focus)
xr6 <- range(c(sc_pre$x, sc_postproj$x)) + c(-0.5, 0.5)
yr6 <- range(c(sc_pre$y, sc_postproj$y)) + c(-0.3, 0.3)
lab6 <- arr |> transmute(airline, group, x = x1, y = y1) |> spread_labels(xr6, yr6, w = 0.07, h = 0.04)
var_pre <- P$variance |> filter(fit == "pre_covid")
p6 <- ggplot() +
  geom_hline(yintercept = 0, colour = "grey85") + geom_vline(xintercept = 0, colour = "grey85") +
  geom_point(data = sc_pre |> filter(!airline %in% focus), aes(x, y), colour = "grey80", size = 3) +
  geom_point(data = others, aes(x, y, colour = group), size = 3, alpha = 0.55) +
  geom_segment(data = arr, aes(x = x0, y = y0, xend = x1, yend = y1, colour = group),
               linewidth = 1.3, arrow = arrow(length = unit(0.3, "cm"), type = "closed")) +
  geom_point(data = arr, aes(x0, y0, colour = group), size = 3.5, shape = 21, fill = "white", stroke = 1.5) +
  geom_text(data = lab6, aes(lx, ly, label = airline, colour = group,
                             fontface = ifelse(group == "focal", "bold", "plain")), size = 5.4, vjust = 0.5, show.legend = FALSE) +
  grp_scale +
  coord_cartesian(xlim = xr6, ylim = yr6) +
  labs(title = "Pre-Covid to post-Covid: Wizz Air and its neighbours",
       subtitle = sprintf("Plane of the pre-Covid relative PCA (axes 1 and 2: %s and %s of variance); white circle = pre-Covid, arrow tip = projected post-Covid; faded points = other airlines post-Covid",
                          pct(var_pre$prop_var[1]), pct(var_pre$prop_var[2])) |> stringr::str_wrap(130),
       x = "Axis 1 (pre-Covid space)", y = "Axis 2 (pre-Covid space)",
       caption = paste0(src_note, "\nPositions are relative to each period's market: a move measures a change in rank, not in level.")) +
  theme_slide() + theme(plot.subtitle = element_text(size = 12))
save_fig(p6, "06_pre_post_map_arrows.png")


# ---------------------------------------------------------------- 6. READING.md
gm <- satisfaction_groups |> filter(period == "post_covid")
sh <- satisfaction_shares |> filter(period == "post_covid")
w <- sh |> filter(airline == FOCAL)
gline <- function(g) {
  r <- gm |> filter(group == g)
  sprintf("%s: mean rating %s, satisfied %s, dissatisfied %s (n=%s)",
          LAB_GROUP[[g]], f2(r$mean_rating), pct(r$share_satisfied), pct(r$share_dissatisfied), fmt_n(r$n))
}
rank_sat <- sh |> arrange(desc(share_satisfied)) |> mutate(rk = row_number())
rk_w <- rank_sat$rk[rank_sat$airline == FOCAL]
small_names <- n_post |> filter(n_post < SMALL_N) |> arrange(n_post) |>
  mutate(s = sprintf("%s (n=%d)", airline, n_post)) |> pull(s)
small_txt <- paste(small_names, collapse = ", ")

# nearest competitors: post-Covid map space (own fit) and projected pre-Covid space
near_own <- dist_to_focal(sc_post_own)
near_means <- dist_to_focal(sc_means_post)
near_food <- dist_to_focal(PF$scores_postfit)
fmt_near <- function(nr, k = 5) {
  nr <- head(nr, k)
  paste(sprintf("%d. %s (%s, %d post-Covid reviews): distance %s", seq_len(nrow(nr)), nr$airline,
                LAB_GROUP[nr$group], n_post$n_post[match(nr$airline, n_post$airline)], f2(nr$dist)),
        collapse = "\n")
}
flag_small <- function(a) ifelse(a %in% n_post$airline[n_post$n_post < SMALL_N], " [small n]", "")

# Wizz Air position and axis reading
ld_post <- P$loadings_postfit
axis_desc <- function(k) {
  v <- ld_post[[paste0("pc", k)]]; names(v) <- ld_post$variable
  v <- v[order(-abs(v))]
  paste(sprintf("%s (%+.2f)", names(v), v), collapse = ", ")
}
wp <- sc_post_own |> filter(airline == FOCAL)
rel_w <- P$rel$post_covid[FOCAL, ]
rel_txt <- paste(sprintf("%s %+.2f", short(names(rel_w)), rel_w), collapse = ", ")

# free position: grid point farthest from every airline, inside the envelope of the scores
free_spot <- function(sc, pad = 0.0) {
  xs <- seq(min(sc$x), max(sc$x), length.out = 80); ys <- seq(min(sc$y), max(sc$y), length.out = 80)
  g <- expand_grid(x = xs, y = ys)
  g$d <- apply(g, 1, function(r) min(sqrt((sc$x - r[1])^2 + (sc$y - r[2])^2)))
  # restrict to the convex hull of the airlines
  h <- chull(sc$x, sc$y); hx <- sc$x[h]; hy <- sc$y[h]
  inside <- sp_in <- function(px, py) {
    n <- length(hx); ins <- FALSE; j <- n
    for (i in seq_len(n)) {
      if (((hy[i] > py) != (hy[j] > py)) && (px < (hx[j] - hx[i]) * (py - hy[i]) / (hy[j] - hy[i]) + hx[i])) ins <- !ins
      j <- i
    }
    ins
  }
  g <- g[mapply(inside, g$x, g$y), ]
  g[which.max(g$d), ]
}
fs_own <- free_spot(sc_post_own)
# profile of the free position: back to the space of standardised sub-ratings
back <- as.numeric(c(fs_own$x, fs_own$y) %*% t(P$pc_post$rotation[, 1:2]))
names(back) <- short(rownames(P$pc_post$rotation))
back_txt <- paste(sprintf("%s %+.2f", names(back), back), collapse = ", ")
fs_means <- free_spot(sc_means_post)
nearest_to_spot <- function(sc, s) {
  d <- sqrt((sc$x - s$x)^2 + (sc$y - s$y)^2); sc$airline[which.min(d)]
}

# sensitivity: same neighbours with food?
top_own <- head(near_own$airline, N_NEAREST)
top_food <- head(near_food$airline, N_NEAREST)
top_means <- head(near_means$airline, N_NEAREST)

# pre/post moves
mv <- arr |> mutate(dx = x1 - x0, dy = y1 - y0, move = sqrt(dx^2 + dy^2))
mv_txt <- paste(sprintf("%s%s: from (%s; %s) to (%s; %s), move %s", mv$airline, flag_small(mv$airline),
                        f2(mv$x0), f2(mv$y0), f2(mv$x1), f2(mv$y1), f2(mv$move)), collapse = "\n   - ")
wm <- mv[mv$airline == FOCAL, ]
pre_near <- dist_to_focal(sc_pre)

hm_w <- subrating_means |> filter(period == "post_covid", airline == FOCAL)
hm_mkt <- econ |> filter(period == "post_covid") |>
  summarise(across(all_of(sub_cols), ~ mean(.x, na.rm = TRUE))) |>
  pivot_longer(everything(), names_to = "subrating", values_to = "market") |>
  mutate(subrating = short(subrating))
hm_cmp <- hm_w |> left_join(hm_mkt, by = "subrating") |> mutate(diff = mean - market)
best <- hm_cmp |> arrange(desc(diff)) |> slice(1)
worst <- hm_cmp |> arrange(diff) |> slice(1)
subtxt <- function(r) sprintf("%s %s against %s for the post-Covid market (n=%d ratings for Wizz Air)",
                              r$subrating, f2(r$mean), f2(r$market), r$n)

# distribution: Wizz Air mode
wd <- dist_df |> filter(airline == FOCAL)
w1 <- wd$share[wd$overall_rating == 1]; w10 <- wd$share[wd$overall_rating == 10]
w1 <- ifelse(length(w1) == 0, 0, w1); w10 <- ifelse(length(w10) == 0, 0, w10)
bi <- post |> group_by(airline) |> summarise(share1 = mean(overall_rating == 1), .groups = "drop") |> arrange(desc(share1))

pp_vals <- P$variance |> filter(fit == "pre_covid")

md <- c(
"# Reading the positioning figures (Economy reviews)",
"",
sprintf("Generated by R/03_positioning.R. Base: %s Economy reviews with a rating and a period; post-Covid = flights from July 2021 onward (%s reviews). Satisfied = rating of 7 or above, dissatisfied = 4 or below, neutral = 5 or 6.",
        fmt_n(nrow(econ)), fmt_n(nrow(post))),
sprintf("**Small n (fewer than %d post-Covid reviews)**: %s. Their positions and shares are unstable and flagged with * (hollow circle) on the maps; do not cite them as established competitors without caveats.", SMALL_N, small_txt),
"",
sprintf("Post-Covid reference figures. Wizz Air: mean rating %s, satisfied %s, neutral %s, dissatisfied %s (n=%s), ranked %s of %d on share of satisfied customers (1 = highest).",
        f2(w$mean_rating), pct(w$share_satisfied), pct(w$share_neutral), pct(w$share_dissatisfied), fmt_n(w$n), ordinal(rk_w), nrow(sh)),
paste0("- ", gline("low_cost")), paste0("- ", gline("network")),
"",
"## Method",
sprintf("- Relative PCA: for each period, the mean of 4 well-populated sub-ratings per airline (seat_comfort, cabin_staff_service, ground_service, value_for_money), expressed as a gap to the market mean of the period (all Economy reviews pooled), then prcomp(center = TRUE, scale. = TRUE). An airline x sub-rating cell enters the PCA only if it has at least %d ratings.", MIN_CELL),
sprintf("- Variance explained (pre-Covid PCA): axis 1 %s, axis 2 %s. Own post-Covid PCA: axis 1 %s, axis 2 %s.",
        pct(pp_vals$prop_var[1]), pct(pp_vals$prop_var[2]), vp("PC1"), vp("PC2")),
"- File pca_scores.csv: period = all (PCA fitted on all periods), pre_covid (pre-Covid PCA), post_covid (post-Covid points PROJECTED into the pre-Covid PCA, hence comparable to the pre-Covid points). The post-Covid map in figure 04 uses the own post-Covid fit, provided in pca_scores_postcovid_own_fit.csv.",
"- Simple-means map (method = means): x = mean value_for_money, y = mean cabin_staff_service (raw values from 1 to 5). Rationale: these two sub-ratings are the best populated and contrast price and service; no PCA in this case, loadings fixed at (1,0) and (0,1).",
"- Sensitivity test: same PCA with food_and_beverages (pca_scores_food_sensitivity.csv).",
"",
"## Figure 01: distribution of post-Covid ratings (01_rating_distribution_postcovid.png)",
sprintf("Wizz Air has %s of ratings of 1 and %s of ratings of 10 (n=%s), for a mean rating of %s: the distribution is polarised at both ends, like the market's.",
        pct(w1), pct(w10), fmt_n(w$n), f2(w$mean_rating)),
sprintf("Highest shares of ratings of 1: %s (%s), then %s (%s)%s.",
        bi$airline[1], pct(bi$share1[1]), bi$airline[2], pct(bi$share1[2]),
        ifelse(FOCAL %in% bi$airline[1:2], "", sprintf("; Wizz Air: %s", pct(w1)))),
sprintf("Comparison of mean ratings: Wizz Air %s against %s for low-cost carriers and %s for network carriers; direct competitors should therefore be sought among low-cost carriers, and this figure says nothing about free positions (see figures 04 and 05).",
        f2(w$mean_rating), f2(gm$mean_rating[gm$group == "low_cost"]), f2(gm$mean_rating[gm$group == "network"])),
"",
"## Figure 02: post-Covid shares of satisfied and dissatisfied customers (02_satisfied_dissatisfied_shares_postcovid.png)",
sprintf("Wizz Air: %s satisfied and %s dissatisfied, ranked %s of %d on share of satisfied customers.", pct(w$share_satisfied), pct(w$share_dissatisfied), ordinal(rk_w), nrow(sh)),
sprintf("Pooled groups: low-cost %s satisfied and %s dissatisfied; network %s satisfied and %s dissatisfied.",
        pct(gm$share_satisfied[gm$group == "low_cost"]), pct(gm$share_dissatisfied[gm$group == "low_cost"]),
        pct(gm$share_satisfied[gm$group == "network"]), pct(gm$share_dissatisfied[gm$group == "network"])),
sprintf("The airlines whose share of satisfied customers is closest to Wizz Air's are %s; this closeness in satisfaction level says nothing about free positions, which are read on the maps.",
        paste(sprintf("%s (%s%s)", head(sh$airline[order(abs(sh$share_satisfied - w$share_satisfied))][sh$airline[order(abs(sh$share_satisfied - w$share_satisfied))] != FOCAL], 3),
                      pct(head(sh$share_satisfied[order(abs(sh$share_satisfied - w$share_satisfied))][sh$airline[order(abs(sh$share_satisfied - w$share_satisfied))] != FOCAL], 3)),
                      flag_small(head(sh$airline[order(abs(sh$share_satisfied - w$share_satisfied))][sh$airline[order(abs(sh$share_satisfied - w$share_satisfied))] != FOCAL], 3))), collapse = ", ")),
"",
"## Figure 03: heatmap of post-Covid sub-ratings (03_subrating_heatmap_postcovid.png)",
sprintf("Wizz Air's least unfavourable gap to the market: %s; most unfavourable gap: %s (gap = Wizz Air mean minus pooled market mean).", subtxt(best), subtxt(worst)),
sprintf("The entertainment and wifi sub-ratings are very sparsely populated for low-cost carriers (see n in the cells; pale cells under 20 ratings) and are not used for the maps; food_and_beverages has %d ratings for Wizz Air post-Covid.",
        hm_w$n[hm_w$subrating == "food_and_beverages"]),
"Free positions are not read on this table but on maps 04 and 05.",
"",
"## Figure 04: post-Covid relative PCA map (04_relative_pca_map_postcovid.png)",
sprintf("Wizz Air is at (%s; %s) on axes 1 and 2; post-Covid gaps to the market mean (scale 1 to 5): %s. Axis 1: %s. Axis 2: %s.",
        f2(wp$x), f2(wp$y), rel_txt, axis_desc(1), axis_desc(2)),
sprintf("Nearest competitors (Euclidean distance in the 1-2 plane): %s.",
        paste(sprintf("%s%s %s", head(near_own$airline, 3), flag_small(head(near_own$airline, 3)), f2(head(near_own$dist, 3))), collapse = ", ")),
sprintf("Position farthest from any airline, inside the envelope of the points: (%s; %s), at %s from %s; it corresponds to standardised gaps of %s, but remains an extrapolation over %d airlines and not a measured market.",
        f2(fs_own$x), f2(fs_own$y), f2(fs_own$d), nearest_to_spot(sc_post_own, fs_own), back_txt, nrow(sc_post_own)),
"",
"## Figure 05: post-Covid simple-means map (05_means_map_postcovid.png)",
sprintf("Wizz Air is at %s on value for money and %s on cabin staff (means from 1 to 5, n=%d and %d ratings).",
        f2(sc_means_post$x[sc_means_post$airline == FOCAL]), f2(sc_means_post$y[sc_means_post$airline == FOCAL]),
        subrating_means$n[subrating_means$period == "post_covid" & subrating_means$airline == FOCAL & subrating_means$subrating == short(MEANS_X)],
        subrating_means$n[subrating_means$period == "post_covid" & subrating_means$airline == FOCAL & subrating_means$subrating == short(MEANS_Y)]),
sprintf("Direct neighbours on this map: %s; with the relative PCA: %s; with the PCA including food_and_beverages: %s. %s",
        paste(sprintf("%s%s %s", head(near_means$airline, 3), flag_small(head(near_means$airline, 3)), f2(head(near_means$dist, 3))), collapse = ", "),
        paste(top_own, collapse = ", "), paste(top_food, collapse = ", "),
        ifelse(setequal(top_own, top_means), "All three maps point to the same three neighbours.",
               sprintf("Neighbours shared by the relative PCA and the simple means: %s.", ifelse(length(intersect(top_own, top_means)) == 0, "none", paste(intersect(top_own, top_means), collapse = ", "))))),
sprintf("Position farthest from any airline inside the envelope of the points: (%s; %s) (price, staff), at %s from %s.",
        f2(fs_means$x), f2(fs_means$y), f2(fs_means$d), nearest_to_spot(sc_means_post, fs_means)),
"",
"## Figure 06: moves from pre-Covid to post-Covid (06_pre_post_map_arrows.png)",
"Arrows for Wizz Air and its 3 post-Covid neighbours in the pre-Covid space (distance of the projection):",
paste0("   - ", mv_txt),
sprintf("In the pre-Covid space, Wizz Air moves by %s (Euclidean distance); its nearest pre-Covid neighbour was %s (%s), projected post-Covid: %s (%s).",
        f2(wm$move), pre_near$airline[1], f2(pre_near$dist[1]), near_proj$airline[1], f2(near_proj$dist[1])),
"Positions are relative to each period's market: a move signals a change in rank relative to the other airlines, not an absolute rise or fall in ratings; free positions are those of figure 04.",
"",
"## Nearest competitors to Wizz Air (Euclidean distance)",
"",
"Post-Covid relative PCA, own fit (plane 1-2, figure 04):",
fmt_near(near_own, 5),
"",
"Relative PCA, post-Covid projected into the pre-Covid space (figure 06):",
fmt_near(near_proj, 5),
"",
"Post-Covid simple means (x = value_for_money, y = cabin_staff_service, figure 05):",
fmt_near(near_means, 5),
"",
"Sensitivity test, PCA with food_and_beverages (own post-Covid fit):",
fmt_near(near_food, 5),
"",
"## Limits",
sprintf("- Post-Covid airline means are computed on few reviews for %s.", small_txt),
"- PCA on 13 points (or fewer if an airline x sub-rating cell has fewer than 10 ratings) and 4 variables: descriptive only, no inference; the axes are unstable if an airline changes.",
"- Positions are relative to the market of the period: the overall rise or fall of the market is erased.",
"- Free positions are geometric extrapolations inside the envelope of the points, not observed customer segments.")
writeLines(md, file.path(out_dir, "READING.md"), useBytes = FALSE)
message("03_positioning.R finished.")
