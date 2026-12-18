# Wizz Air passenger review monitor (Shiny dashboard).
# The app prepares no data: it reads data/clean/reviews.csv and outputs/ (see docs/OUTPUT_CONTRACT.md).
# Launch from the project root: shiny::runApp("app")
# Data root: environment variable WIZZ_DATA_ROOT (defaults to the project root).

library(shiny)
library(bslib)
library(plotly)
library(DT)
library(dplyr)
library(tidyr)

# ---- Configuration -------------------------------------------------------------------------
ROOT <- {
  r <- Sys.getenv("WIZZ_DATA_ROOT", unset = "")
  # runApp() sets the working directory to app/, so a relative path is read from the project root (parent folder)
  if (nzchar(r) && grepl("^(/|~|[A-Za-z]:)", r)) normalizePath(r, mustWork = FALSE)
  else if (nzchar(r)) normalizePath(file.path(getwd(), "..", r), mustWork = FALSE)
  # standalone bundle (deploy/): the data sits next to app.R
  else if (file.exists(file.path(getwd(), "data", "clean", "reviews.csv"))) normalizePath(getwd(), mustWork = FALSE)
  else normalizePath(file.path(getwd(), ".."), mustWork = FALSE)
}
SAT_MIN <- 7   # satisfied: rating >= 7
INSAT_MAX <- 4 # dissatisfied: rating <= 4

GROUP_LAB <- c(focal = "Wizz Air", low_cost = "Low-cost", network = "Network carriers")
GROUP_COL <- c(focal = "#C6007E", low_cost = "#2A6F97", network = "#8A8F98")   # same palette as the deck
CAT_COL <- c(Dissatisfied = "#C0392B", Neutral = "#C9CED6", Satisfied = "#1B7F79")
PERIOD_LAB <- c(all = "All periods", post_covid = "Post-Covid (mid-2021 onward)", pre_covid = "Pre-Covid (reference)")
SUB_LAB <- c(seat_comfort = "Seat comfort", cabin_staff_service = "Cabin staff service",
             staff_service = "Cabin staff service", ground_service = "Ground service",
             value_for_money = "Value for money", food_beverages = "Food and beverages",
             food_and_beverages = "Food and beverages",
             inflight_entertainment = "Inflight entertainment", wifi_connectivity = "Wi-Fi and connectivity",
             wifi_and_connectivity = "Wi-Fi and connectivity")
GROUP_COL_LAB <- setNames(c("#C6007E", "#2A6F97", "#8A8F98"), c("Wizz Air", "Low-cost", "Network carriers"))
# Airline label on a plotly axis: Wizz Air in bold
bold_wizz <- function(x) ifelse(x == "Wizz Air", "<b>Wizz Air</b>", x)

sub_label <- function(x) {
  k <- sub("^sub_", "", x)
  out <- unname(SUB_LAB[k])
  fallback <- tools::toTitleCase(gsub("_", " ", k))
  ifelse(is.na(out), fallback, out)
}

# ---- Data loading (no preparation, read-only) ----------------------------
safe_csv <- function(rel) {
  p <- file.path(ROOT, rel)
  if (!file.exists(p)) return(NULL)
  tryCatch(utils::read.csv(p, stringsAsFactors = FALSE, check.names = FALSE, encoding = "UTF-8",
                           na.strings = c("NA", "")), error = function(e) NULL)
}

load_all <- function() {
  rev <- safe_csv("data/clean/reviews.csv")
  sub_cols <- character(0)
  if (!is.null(rev)) {
    sub_cols <- grep("^sub_", names(rev), value = TRUE)
    rev$review_date <- suppressWarnings(as.Date(rev$review_date))
    rev$overall_rating <- suppressWarnings(as.numeric(rev$overall_rating))
    for (s in sub_cols) rev[[s]] <- suppressWarnings(as.numeric(rev[[s]]))
    rev <- rev[!is.na(rev$overall_rating), , drop = FALSE]
    # The brief asks for Economy class only (same base as all analyses).
    if ("cabin" %in% names(rev)) rev <- rev[!is.na(rev$cabin) & rev$cabin == "Economy", , drop = FALSE]
    rev$cat <- factor(ifelse(rev$overall_rating >= SAT_MIN, "Satisfied",
                             ifelse(rev$overall_rating <= INSAT_MAX, "Dissatisfied", "Neutral")),
                      levels = c("Dissatisfied", "Neutral", "Satisfied"))
  }
  list(reviews = rev, sub_cols = sub_cols,
       labels = safe_csv("outputs/topics/topic_labels.csv"),
       doc_topics = safe_csv("outputs/topics/doc_topics.csv"),
       drivers = safe_csv("outputs/topics/topic_drivers.csv"),
       ip = safe_csv("outputs/topics/importance_performance.csv"),
       examples = safe_csv("outputs/topics/topic_examples.csv"),
       pca = safe_csv("outputs/positioning/pca_scores.csv"),
       submeans = safe_csv("outputs/positioning/subrating_means.csv"))
}

# ---- Helpers -------------------------------------------------------------------------
filter_period <- function(df, per) if (is.null(df) || per == "all" || !"period" %in% names(df)) df else df[!is.na(df$period) & df$period == per, , drop = FALSE]
need_data <- function(x, what) validate(need(!is.null(x) && nrow(x) > 0, paste0("Data unavailable: ", what, ".")))
MSG_REV <- "data/clean/reviews.csv is missing or empty. Run R/01_crawl.R then R/02_clean.R, then reload the data."
MSG_TOP <- "a file in outputs/topics/ is missing (topic_labels, doc_topics, topic_drivers, importance_performance or topic_examples). Run the topic analysis then reload the data"

fmt1 <- function(x) ifelse(is.na(x), "n/a", formatC(x, format = "f", digits = 1, decimal.mark = "."))
pct <- function(x) ifelse(is.na(x), "n/a", paste0(formatC(100 * x, format = "f", digits = 0), "%"))

style_plot <- function(p) {
  p %>% layout(font = list(family = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", size = 12, color = "#33383f"),
               paper_bgcolor = "rgba(0,0,0,0)", plot_bgcolor = "rgba(0,0,0,0)",
               legend = list(orientation = "h", y = -0.32, x = 0, xanchor = "left"), margin = list(t = 30, b = 70)) %>%
    config(displaylogo = FALSE, modeBarButtonsToRemove = c("lasso2d", "select2d"))
}

topic_cols <- function(df) { tc <- grep("^topic_[0-9]+$", names(df), value = TRUE); tc[order(as.integer(sub("topic_", "", tc)))] }

topic_shares <- function(doc, labels, by = "airline") {
  tc <- topic_cols(doc)
  doc %>% group_by(across(all_of(by))) %>% summarise(across(all_of(tc), ~ mean(.x, na.rm = TRUE)), n = n(), .groups = "drop") %>%
    pivot_longer(all_of(tc), names_to = "tcol", values_to = "share") %>%
    mutate(topic = as.integer(sub("topic_", "", tcol))) %>%
    left_join(labels[, c("topic", "label")], by = "topic") %>% mutate(label = ifelse(is.na(label), paste("Topic", topic), label))
}

card_note <- function(...) div(class = "small text-muted", ...)

# ---- User interface ---------------------------------------------------------------------------
theme <- bs_theme(version = 5, bg = "#FFFFFF", fg = "#1F242D", primary = "#C6007E", secondary = "#5B6370",
                  base_font = font_collection("system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"),
                  "navbar-bg" = "#FFFFFF", "border-radius" = ".6rem", "card-border-color" = "#E7E9EE") %>%
  bs_add_rules("
    body { background: #F4F5F8; }
    .navbar { border-bottom: 1px solid #E7E9EE; box-shadow: 0 1px 0 rgba(0,0,0,.02); }
    .navbar-brand { font-weight: 700; letter-spacing: -.01em; }
    .navbar-brand::before { content: ''; display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #C6007E; margin-right: 8px; }
    .navbar .nav-link { font-weight: 500; color: #5B6370; padding-bottom: .6rem; }
    .navbar .nav-link.active { color: #C6007E; box-shadow: inset 0 -3px 0 #C6007E; }
    .header-bar { background: #FFFFFF; border-bottom: 1px solid #E7E9EE; padding: 10px 16px; }
    .header-bar .form-group, .header-bar .shiny-input-container { margin-bottom: 0; }
    .header-bar label.control-label { font-size: .75rem; text-transform: uppercase; letter-spacing: .05em; color: #5B6370; margin-bottom: 2px; }
    .kpi-row .bslib-value-box { border-radius: .7rem; }
    .kpi-row .value-box-title { font-size: .72rem; text-transform: uppercase; letter-spacing: .05em; opacity: .9; }
    .kpi-row .value-box-value { font-size: 1.7rem; font-weight: 700; line-height: 1.15; }
    .kpi-row .value-box-showcase, .kpi-row p { margin-bottom: 0; }
    .kpi-row .bslib-value-box .value-box-area { padding: .55rem .9rem; }
    .kpi-row .bslib-value-box.bg-secondary { background: #FFFFFF !important; color: #1F242D !important; border: 1px solid #E7E9EE; border-left: 4px solid #8A8F98; }
    .card { border-radius: .8rem; box-shadow: 0 1px 2px rgba(16,24,40,.05); }
    .card-header { font-weight: 600; background: #FFFFFF; border-bottom: 1px solid #EEF0F4; font-size: .95rem; }
    .bslib-sidebar-layout > .sidebar { background: #FBFBFD; }
    .callout { border-left: 4px solid #C6007E; background: #FDF2F8; padding: 10px 14px; border-radius: 6px; margin-bottom: 12px; }
    .dataTables_wrapper { font-size: .85rem; }
    table.dataTable thead th { font-size: .78rem; text-transform: uppercase; letter-spacing: .03em; color: #5B6370; }
  ")

header_ui <- div(class = "header-bar",
  layout_columns(col_widths = c(3, 3, 3, 3), fill = FALSE, class = "kpi-row",
    div(selectInput("period", "Analysis period", choices = setNames(names(PERIOD_LAB), PERIOD_LAB), selected = "post_covid", width = "100%"),
        actionButton("reload", "Reload data", class = "btn-outline-primary btn-sm", style = "margin-top: 4px;")),
    value_box("Wizz Air average rating", textOutput("kpi_mean"), textOutput("kpi_mean_sub"), theme = "primary", height = "122px"),
    value_box("Share of dissatisfied", textOutput("kpi_unsat"), textOutput("kpi_unsat_sub"), theme = "secondary", height = "122px"),
    value_box("Gap vs low-cost", textOutput("kpi_gap"), textOutput("kpi_gap_sub"), theme = "secondary", height = "122px")))

ui <- page_navbar(
  title = "Wizz Air: passenger review monitor", theme = theme, header = header_ui, lang = "en", fillable = FALSE,
  nav_panel("Market overview",
    layout_sidebar(sidebar = sidebar(width = 280,
        checkboxGroupInput("t1_groups", "Groups", choices = setNames(names(GROUP_LAB), GROUP_LAB), selected = names(GROUP_LAB)),
        selectizeInput("t1_airlines", "Airlines (empty = all)", choices = NULL, multiple = TRUE),
        card_note("The group and airline filters apply to this tab. The period is set at the top of the page.")),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Number of reviews by airline"), plotlyOutput("t1_vol", height = "340px")),
        card(card_header("Shares of satisfied, neutral and dissatisfied reviews"), plotlyOutput("t1_share", height = "340px"))),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Overall rating distribution by group (share of reviews)"), plotlyOutput("t1_dist", height = "320px")),
        card(card_header("Reviews per quarter"), plotlyOutput("t1_time", height = "320px"))),
      card(card_header("Summary by airline"), DTOutput("t1_table")))),
  nav_panel("Positioning",
    layout_sidebar(sidebar = sidebar(width = 280,
        selectizeInput("t2_airlines", "Airlines (empty = all)", choices = NULL, multiple = TRUE),
        uiOutput("t2_method_ui"),
        card_note("The map and the heatmap follow the period chosen at the top of the page.")),
      uiOutput("t2_map_note"),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Positioning map (PCA)"), plotlyOutput("t2_map", height = "460px")),
        card(card_header("Heatmap of average sub-ratings (out of 5)"), plotlyOutput("t2_heat", height = "460px"))),
      card_note("An empty cell means the airline does not offer this sub-rating or no review reports it."))),
  nav_panel("Topics and drivers",
    layout_sidebar(sidebar = sidebar(width = 280,
        selectizeInput("t3_airlines", "Airlines for topic shares (empty = all)", choices = NULL, multiple = TRUE),
        selectInput("t3_topic", "Topic for example reviews", choices = NULL),
        selectInput("t3_ex_airline", "Filter examples by airline", choices = "All"),
        card_note("Models are not recomputed here: the dashboard reads the files in outputs/topics/.")),
      layout_columns(col_widths = c(7, 5),
        card(card_header("Topic shares by airline"), plotlyOutput("t3_shares", height = "420px")),
        card(card_header("Driver importance: effect on rating for +10 pt of share"), plotlyOutput("t3_drivers", height = "420px"))),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Importance-performance matrix, Wizz Air"), plotlyOutput("t3_ip", height = "420px"),
             uiOutput("t3_ip_legend"),
             card_note("Horizontal axis: importance of the topic for the rating. Vertical axis: Wizz Air share minus competitors' share. Red marks a topic associated with a lower rating: if it is above zero, Wizz Air is mentioned more on it than its competitors.")),
        card(card_header("Top terms by topic"), DTOutput("t3_terms"))),
      card(card_header("Example reviews"), DTOutput("t3_examples")))),
  nav_panel("Head-to-head",
    layout_sidebar(sidebar = sidebar(width = 280,
        selectInput("t4_comp", "Competitor", choices = NULL),
        card_note("Wizz Air is compared with the chosen competitor over the period set at the top of the page.")),
      uiOutput("t4_head"),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Overall rating distribution (share of reviews)"), plotlyOutput("t4_dist", height = "320px")),
        card(card_header("Average sub-ratings (out of 5)"), plotlyOutput("t4_subs", height = "320px"))),
      card(card_header("Topic shares"), plotlyOutput("t4_topics", height = "340px")),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Typical complaints: Wizz Air (lowest-rated reviews)"), DTOutput("t4_wizz")),
        card(card_header("Typical complaints: the competitor (lowest-rated reviews)"), DTOutput("t4_comp_tbl"))))),
  nav_panel("Simulation",
    layout_sidebar(sidebar = sidebar(width = 360,
        h6("Change in the share of each topic in Wizz Air reviews (percentage points)"),
        uiOutput("sim_sliders"),
        actionButton("sim_reset", "Reset to zero", class = "btn-outline-secondary btn-sm")),
      div(class = "callout", strong("Association, not causation. "),
          "The predicted rating adds up the coefficients of the regression of ratings on topic shares (outputs/topics/topic_drivers.csv). ",
          "It describes how reviews are organised around the rating; it does not prove that improving a topic would raise the rating by that amount. ",
          "Share changes are not renormalised (the sum of shares may differ from 100%). ",
          "Preset scenario: bring Wizz Air's share of cancellations, refunds and customer service down to the competitors' level (minus 9 points)."),
      layout_columns(col_widths = c(4, 4, 4), fill = FALSE,
        value_box("Current Wizz Air rating", textOutput("sim_base"), theme = "secondary", height = "110px"),
        value_box("Predicted rating (indicative)", textOutput("sim_pred"), theme = "primary", height = "110px"),
        value_box("Change", textOutput("sim_delta"), theme = "secondary", height = "110px")),
      card(card_header("Contribution of each topic to the rating change"), plotlyOutput("sim_plot", height = "380px"),
           uiOutput("sim_caveats")))),
  nav_panel("Notes for users", uiOutput("t5")),
  footer = div(class = "text-muted small text-center py-3", "Data: course replica site, reviews from March 2023. Decision-support tool, to be read with the limitations listed in the Notes for users tab.")
)

# ---- Server -----------------------------------------------------------------------------
server <- function(input, output, session) {
  store <- reactiveVal(load_all())
  observeEvent(input$reload, { store(load_all()); showNotification("Data reloaded.", type = "message") })
  d <- reactive(store())

  # Data filtered by the global period
  rev_p <- reactive({ r <- d()$reviews; need_data(r, MSG_REV); filter_period(r, input$period) })
  wizz_p <- reactive(rev_p() %>% filter(group == "focal"))
  per_lab <- reactive(c(all = "All periods", post_covid = "Post-Covid", pre_covid = "Pre-Covid")[[input$period]])

  # Update the airline lists
  observe({
    r <- d()$reviews; if (is.null(r)) return()
    air <- sort(unique(r$airline))
    for (id in c("t1_airlines", "t2_airlines", "t3_airlines")) updateSelectizeInput(session, id, choices = air, server = FALSE)
    comp <- setdiff(air, unique(r$airline[r$group == "focal"]))
    updateSelectInput(session, "t4_comp", choices = comp)
  })
  observe({
    l <- d()$labels
    if (!is.null(l)) updateSelectInput(session, "t3_topic", choices = setNames(l$topic, l$label))
    e <- d()$examples
    if (!is.null(e)) updateSelectInput(session, "t3_ex_airline", choices = c("All", sort(unique(e$airline))))
  })

  # ---- Header: 3 key figures
  kpis <- reactive({
    r <- d()$reviews
    if (is.null(r)) return(NULL)
    r <- filter_period(r, input$period)
    w <- r[r$group == "focal", ]; lc <- r[r$group == "low_cost", ]
    list(n_w = nrow(w), n_lc = nrow(lc), mean_w = mean(w$overall_rating), unsat_w = mean(w$overall_rating <= INSAT_MAX),
         mean_lc = mean(lc$overall_rating))
  })
  output$kpi_mean <- renderText({ k <- kpis(); if (is.null(k)) "n/a" else fmt1(k$mean_w) })
  output$kpi_mean_sub <- renderText({ k <- kpis(); if (is.null(k)) "Data missing" else paste0(per_lab(), " · ", k$n_w, " reviews") })
  output$kpi_unsat <- renderText({ k <- kpis(); if (is.null(k)) "n/a" else pct(k$unsat_w) })
  output$kpi_unsat_sub <- renderText({ k <- kpis(); if (is.null(k)) "Data missing" else paste0(per_lab(), " · rating of 4 or less (", k$n_w, " reviews)") })
  output$kpi_gap <- renderText({ k <- kpis(); if (is.null(k)) "n/a" else { g <- k$mean_w - k$mean_lc; if (is.na(g)) "n/a" else paste0(ifelse(g > 0, "+", ""), fmt1(g), " pt") } })
  output$kpi_gap_sub <- renderText({ k <- kpis(); if (is.null(k)) "Data missing" else paste0("Low-cost: ", fmt1(k$mean_lc), " out of 10 (", k$n_lc, " reviews)") })

  # ---- Tab 1: market overview
  t1 <- reactive({
    r <- rev_p() %>% filter(group %in% input$t1_groups)
    if (length(input$t1_airlines)) r <- r %>% filter(airline %in% input$t1_airlines)
    validate(need(nrow(r) > 0, "No reviews for these filters."))
    r
  })
  output$t1_vol <- renderPlotly({
    x <- t1() %>% count(airline, group) %>% arrange(n) %>% mutate(airline = factor(airline, levels = airline),
                                                                  group_lab = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)))
    plot_ly(x, x = ~n, y = ~airline, color = ~group_lab, colors = GROUP_COL_LAB, type = "bar", orientation = "h",
            text = ~paste0(airline, ": ", n, " reviews"), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = "Number of reviews"), yaxis = list(title = "")) %>% style_plot()
  })
  output$t1_share <- renderPlotly({
    x <- t1() %>% count(airline, cat) %>% group_by(airline) %>% mutate(p = n / sum(n)) %>% ungroup()
    ord <- x %>% filter(cat == "Satisfied") %>% arrange(p) %>% pull(airline)
    ord <- c(setdiff(unique(x$airline), ord), ord)
    x$airline <- factor(x$airline, levels = ord)
    plot_ly(x, x = ~p, y = ~airline, color = ~cat, colors = CAT_COL, type = "bar", orientation = "h",
            text = ~paste0(airline, ", ", cat, ": ", round(100 * p), "% (", n, " reviews)"), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "stack", xaxis = list(title = "Share of reviews", tickformat = ".0%"), yaxis = list(title = "")) %>% style_plot()
  })
  output$t1_dist <- renderPlotly({
    x <- t1() %>% mutate(rating = round(overall_rating)) %>% count(group, rating) %>% group_by(group) %>% mutate(p = n / sum(n)) %>% ungroup() %>%
      mutate(group_lab = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)))
    plot_ly(x, x = ~rating, y = ~p, color = ~group_lab, colors = GROUP_COL_LAB, type = "bar",
            text = ~paste0(group_lab, ", rating ", rating, ": ", round(100 * p), "%"), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Overall rating", dtick = 1), yaxis = list(title = "Share of reviews", tickformat = ".0%")) %>% style_plot()
  })
  output$t1_time <- renderPlotly({
    r <- t1() %>% filter(!is.na(review_date))
    validate(need(nrow(r) > 0, "No date available for these reviews."))
    m <- as.integer(format(r$review_date, "%m"))
    r$quarter <- as.Date(sprintf("%s-%02d-01", format(r$review_date, "%Y"), (m - 1) %/% 3 * 3 + 1))
    x <- r %>% count(quarter, group) %>% mutate(group_lab = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)))
    plot_ly(x, x = ~quarter, y = ~n, color = ~group_lab, colors = GROUP_COL_LAB, type = "scatter", mode = "lines+markers",
            text = ~paste0(group_lab, ": ", n, " reviews"), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = ""), yaxis = list(title = "Reviews per quarter")) %>% style_plot()
  })
  output$t1_table <- renderDT({
    x <- t1() %>% group_by(Airline = airline, Group = GROUP_LAB[group]) %>%
      summarise(Reviews = n(), `Average rating` = round(mean(overall_rating), 2),
                `Satisfied (%)` = round(100 * mean(cat == "Satisfied")), `Neutral (%)` = round(100 * mean(cat == "Neutral")),
                `Dissatisfied (%)` = round(100 * mean(cat == "Dissatisfied")), .groups = "drop") %>% arrange(desc(`Average rating`))
    datatable(x, rownames = FALSE, options = list(pageLength = 15, dom = "tp"))
  })

  # ---- Tab 2: positioning
  output$t2_method_ui <- renderUI({
    if (!is.null(d()$pca)) radioButtons("t2_method", "Map method",
        choices = c("Relative PCA (file)" = "pca_relative", "Simple means (file)" = "means"), selected = "pca_relative")
    else card_note("outputs/positioning/pca_scores.csv is missing: the PCA is computed on the fly from the sub-rating means.")
  })
  pos_sel <- reactive({ r <- rev_p(); if (length(input$t2_airlines)) r <- r %>% filter(airline %in% input$t2_airlines); r })
  map_data <- reactive({
    p <- d()$pca; method <- input$t2_method %||% "pca_relative"
    if (!is.null(p)) {
      x <- p %>% filter(period == input$period, method == !!method)
      if (length(input$t2_airlines)) x <- x %>% filter(airline %in% input$t2_airlines)
      if (nrow(x) >= 3) return(list(df = x, src = "file", note = NULL))
    }
    r <- pos_sel(); sc <- d()$sub_cols
    validate(need(length(sc) >= 2, "Not enough sub-ratings for a map."))
    m <- r %>% group_by(airline, group) %>% summarise(across(all_of(sc), ~ mean(.x, na.rm = TRUE)), .groups = "drop")
    mat <- as.matrix(m[sc]); mat[is.nan(mat)] <- NA
    keep <- colSums(is.na(mat)) == 0
    mat <- mat[, keep, drop = FALSE]
    validate(need(ncol(mat) >= 2 && nrow(mat) >= 3, "Not enough airlines or shared sub-ratings to compute a PCA on the fly."))
    pc <- prcomp(mat, scale. = TRUE)
    list(df = data.frame(airline = m$airline, group = m$group, x = pc$x[, 1], y = pc$x[, 2]), src = "on_the_fly",
         note = paste0("PCA computed on the fly from the sub-ratings shared by all displayed airlines: ",
                       paste(sub_label(sc[keep]), collapse = ", "), ". Variance explained by the two axes: ",
                       round(100 * sum(pc$sdev[1:2]^2) / sum(pc$sdev^2)), "%."))
  })
  output$t2_map_note <- renderUI({
    m <- tryCatch(map_data(), error = function(e) NULL)
    if (!is.null(m) && !is.null(m$note)) div(class = "callout", m$note)
    else if (!is.null(m)) card_note("Map read from outputs/positioning/pca_scores.csv.")
  })
  output$t2_map <- renderPlotly({
    m <- map_data()$df %>% mutate(group_lab = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)), is_w = group == "focal") %>% arrange(x)
    # labels alternate above and below the points to limit overlaps
    # greedy placement: above by default, then below, then right if a close neighbour already occupies the spot
    xr <- diff(range(m$x)); yr <- diff(range(m$y)); if (!is.finite(xr) || xr == 0) xr <- 1; if (!is.finite(yr) || yr == 0) yr <- 1
    m$pos <- "top center"
    for (i in seq_len(nrow(m))) {
      near <- which(seq_len(nrow(m)) < i & abs(m$x - m$x[i]) < .22 * xr & abs(m$y - m$y[i]) < .16 * yr)
      if (m$is_w[i]) next
      if (any(m$pos[near] == "top center")) m$pos[i] <- "bottom center"
      if (any(m$pos[near] == "top center") && any(m$pos[near] == "bottom center")) m$pos[i] <- "middle right"
    }
    m$lab <- ifelse(m$is_w, "<b>Wizz Air</b>", m$airline); m$sz <- ifelse(m$is_w, 20, 12)
    plot_ly(m, x = ~x, y = ~y, color = ~group_lab, colors = GROUP_COL_LAB, type = "scatter", mode = "markers+text", text = ~lab,
            textposition = ~pos, textfont = list(size = 12), marker = list(size = ~sz, line = list(color = "white", width = 1.5)),
            hoverinfo = "text", hovertext = ~paste0(airline, " (", group_lab, ")")) %>%
      layout(xaxis = list(title = "Axis 1", zeroline = TRUE, zerolinecolor = "#C9CED6", gridcolor = "#EEF0F4"),
             yaxis = list(title = "Axis 2", zeroline = TRUE, zerolinecolor = "#C9CED6", gridcolor = "#EEF0F4")) %>% style_plot()
  })
  output$t2_heat <- renderPlotly({
    sm <- d()$submeans
    x <- NULL
    if (!is.null(sm)) {
      x <- sm %>% filter(period == input$period) %>% select(airline, group, subrating, mean)
      if (nrow(x) == 0) x <- NULL
    }
    if (is.null(x)) {
      r <- pos_sel(); sc <- d()$sub_cols
      validate(need(length(sc) > 0, "No sub-rating available."))
      x <- r %>% group_by(airline, group) %>% summarise(across(all_of(sc), ~ mean(.x, na.rm = TRUE)), .groups = "drop") %>%
        pivot_longer(all_of(sc), names_to = "subrating", values_to = "mean")
    }
    x$mean[is.nan(x$mean)] <- NA
    if (length(input$t2_airlines)) x <- x %>% filter(airline %in% input$t2_airlines)
    x$lab <- sub_label(x$subrating)
    x <- x %>% mutate(airline = factor(airline, levels = unique(airline[order(match(group, c("focal", "low_cost", "network")), airline)])))
    w <- x %>% select(lab, airline, mean) %>% pivot_wider(names_from = airline, values_from = mean)
    z <- as.matrix(w[-1]); rownames(z) <- w$lab
    ann <- expand.grid(i = seq_len(nrow(z)), j = seq_len(ncol(z)))
    ann <- ann[!is.na(z[cbind(ann$i, ann$j)]), ]
    plot_ly(x = colnames(z), y = rownames(z), z = z, type = "heatmap", colors = "YlGnBu", zmin = 1, zmax = 5,
            hovertemplate = "%{x}<br>%{y}: %{z:.2f}<extra></extra>", colorbar = list(title = "Rating")) %>%
      layout(annotations = lapply(seq_len(nrow(ann)), function(k) list(x = colnames(z)[ann$j[k]], y = rownames(z)[ann$i[k]],
               text = sprintf("%.1f", z[ann$i[k], ann$j[k]]), showarrow = FALSE, font = list(size = 11,
               color = ifelse(z[ann$i[k], ann$j[k]] > 3.8, "white", "#222")))),
             xaxis = list(title = "", tickangle = -40, tickmode = "array", tickvals = colnames(z), ticktext = bold_wizz(colnames(z))),
             yaxis = list(title = "", autorange = "reversed", automargin = TRUE)) %>% style_plot()
  })

  # ---- Tab 3: topics and drivers
  topics_ok <- reactive({
    dd <- d()
    validate(need(!is.null(dd$labels) && !is.null(dd$doc_topics) && !is.null(dd$drivers), paste0("Data unavailable: ", MSG_TOP, ".")))
    dd
  })
  output$t3_shares <- renderPlotly({
    dd <- topics_ok()
    doc <- filter_period(dd$doc_topics, input$period)
    if (length(input$t3_airlines)) doc <- doc %>% filter(airline %in% input$t3_airlines)
    validate(need(nrow(doc) > 0, "No reviews with topics for these filters."))
    s <- topic_shares(doc, dd$labels) %>% arrange(topic)
    # airlines in columns (Wizz Air first, then low-cost, then network), topics in rows
    gmap <- doc %>% distinct(airline, group)
    ord <- gmap$airline[order(match(gmap$group, c("focal", "low_cost", "network")), gmap$airline)]
    z <- s %>% select(airline, label, share) %>% pivot_wider(names_from = airline, values_from = share)
    mat <- as.matrix(z[-1]); rownames(mat) <- z$label
    mat <- mat[, intersect(ord, colnames(mat)), drop = FALSE]
    ann <- expand.grid(i = seq_len(nrow(mat)), j = seq_len(ncol(mat)))
    mx <- max(mat, na.rm = TRUE)
    plot_ly(x = colnames(mat), y = rownames(mat), z = mat, type = "heatmap", colors = "Purples",
            hovertemplate = "%{y}<br>%{x}: %{z:.1%}<extra></extra>", colorbar = list(title = "Share", tickformat = ".0%")) %>%
      layout(annotations = lapply(seq_len(nrow(ann)), function(k) { v <- mat[ann$i[k], ann$j[k]]
               list(x = colnames(mat)[ann$j[k]], y = rownames(mat)[ann$i[k]], text = sprintf("%.0f", 100 * v), showarrow = FALSE,
                    font = list(size = 10, color = ifelse(v > .6 * mx, "white", "#33383f"))) }),
             xaxis = list(title = "", tickangle = -40, tickmode = "array", tickvals = colnames(mat), ticktext = bold_wizz(colnames(mat))),
             yaxis = list(title = "", autorange = "reversed", automargin = TRUE)) %>% style_plot()
  })
  output$t3_drivers <- renderPlotly({
    dr <- topics_ok()$drivers %>% arrange(coef) %>% mutate(label = factor(label, levels = label))
    plot_ly(dr, x = ~coef, y = ~label, type = "bar", orientation = "h",
            marker = list(color = ifelse(dr$coef < 0, "#C0392B", "#1B7F79")),
            error_x = list(type = "data", array = ~(1.96 * se), color = "#555"),
            text = ~paste0(label, "<br>effect: ", round(coef, 2), " rating pt for +10 pt of share<br>p = ", signif(p_value, 2)), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = "", zerolinecolor = "#8A8F98"),
             yaxis = list(title = "", automargin = TRUE, tickfont = list(size = 11))) %>% style_plot()
  })
  output$t3_ip <- renderPlotly({
    dd <- topics_ok(); validate(need(!is.null(dd$ip), paste0("Data unavailable: ", MSG_TOP, ".")))
    x <- dd$ip %>% left_join(dd$drivers[, c("topic", "coef")], by = "topic")
    x$sens <- ifelse(x$coef < 0, "Associated with a lower rating", "Associated with a higher rating")
    mx <- median(x$importance, na.rm = TRUE)
    plot_ly(x, x = ~importance, y = ~gap, color = ~sens, colors = c("Associated with a lower rating" = "#C0392B", "Associated with a higher rating" = "#1B7F79"),
            type = "scatter", mode = "markers+text", text = ~paste0("T", topic), textposition = "top center", textfont = list(size = 12),
            marker = list(size = ~pmax(10, 120 * wizz_share), sizemode = "diameter", opacity = .75), hoverinfo = "text",
            hovertext = ~paste0(label, "<br>Wizz Air share: ", pct(wizz_share), "<br>Competitors' share: ", pct(competitor_share),
                                "<br>Importance: ", round(importance, 2))) %>%
      layout(shapes = list(list(type = "line", x0 = mx, x1 = mx, y0 = 0, y1 = 1, yref = "paper", line = list(dash = "dot", color = "#999")),
                           list(type = "line", x0 = 0, x1 = 1, xref = "paper", y0 = 0, y1 = 0, line = list(dash = "dot", color = "#999"))),
             xaxis = list(title = "Importance (0 to 1)"), yaxis = list(title = "Wizz Air share minus competitors' share", tickformat = ".0%")) %>% style_plot()
  })
  output$t3_ip_legend <- renderUI({
    l <- d()$labels; if (is.null(l)) return(NULL)
    l <- l[order(l$topic), ]
    div(class = "small", style = "display:grid; grid-template-columns: 1fr 1fr; gap: 2px 16px; padding: 6px 4px 8px 4px; color:#33383f;",
        lapply(seq_len(nrow(l)), function(i) div(tags$b(paste0("T", l$topic[i])), " ", l$label[i])))
  })
  output$t3_terms <- renderDT({
    l <- topics_ok()$labels
    l <- l[intersect(c("topic", "label", "top_terms"), names(l))]
    names(l) <- c(topic = "Topic", label = "Label", top_terms = "Top terms")[names(l)]
    datatable(l, rownames = FALSE, options = list(pageLength = 10, dom = "tp", scrollX = TRUE,
              columnDefs = list(list(width = "170px", targets = 1), list(width = "260px", targets = 2))))
  })
  output$t3_examples <- renderDT({
    dd <- topics_ok(); validate(need(!is.null(dd$examples), paste0("Data unavailable: ", MSG_TOP, ".")))
    e <- dd$examples %>% filter(topic == as.integer(input$t3_topic %||% dd$labels$topic[1]))
    if (!is.null(input$t3_ex_airline) && input$t3_ex_airline != "All") e <- e %>% filter(airline == input$t3_ex_airline)
    validate(need(nrow(e) > 0, "No example review for this topic and airline."))
    datatable(e %>% transmute(Airline = airline, Rating = overall_rating, Excerpt = excerpt), rownames = FALSE, options = list(pageLength = 6, dom = "tp"))
  })

  # ---- Tab 4: head-to-head
  pair <- reactive({
    validate(need(!is.null(input$t4_comp) && nzchar(input$t4_comp), "Choose a competitor."))
    r <- rev_p() %>% filter(group == "focal" | airline == input$t4_comp)
    r$side <- ifelse(r$group == "focal", "Wizz Air", input$t4_comp)
    validate(need(any(r$side == "Wizz Air") && any(r$side != "Wizz Air"), "No reviews for one of the two airlines in this period."))
    r
  })
  SIDE_COL <- function(comp) setNames(c("#C6007E", "#2A6F97"), c("Wizz Air", comp))
  output$t4_head <- renderUI({
    r <- pair(); s <- r %>% group_by(side) %>% summarise(n = n(), m = mean(overall_rating), u = mean(cat == "Dissatisfied"), s = mean(cat == "Satisfied"))
    boxes <- lapply(seq_len(nrow(s)), function(i)
      value_box(s$side[i], paste0(fmt1(s$m[i]), " / 10"), paste0(s$n[i], " reviews, ", pct(s$s[i]), " satisfied, ", pct(s$u[i]), " dissatisfied"),
                theme = ifelse(s$side[i] == "Wizz Air", "primary", "secondary"), height = "120px"))
    do.call(layout_columns, c(list(col_widths = c(6, 6), fill = FALSE), boxes))
  })
  output$t4_dist <- renderPlotly({
    r <- pair(); x <- r %>% mutate(rating = round(overall_rating)) %>% count(side, rating) %>% group_by(side) %>% mutate(p = n / sum(n)) %>% ungroup()
    plot_ly(x, x = ~rating, y = ~p, color = ~side, colors = SIDE_COL(input$t4_comp), type = "bar",
            text = ~paste0(side, ", rating ", rating, ": ", round(100 * p), "%"), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Overall rating", dtick = 1), yaxis = list(title = "Share of reviews", tickformat = ".0%")) %>% style_plot()
  })
  output$t4_subs <- renderPlotly({
    r <- pair(); sc <- d()$sub_cols; validate(need(length(sc) > 0, "No sub-rating available."))
    x <- r %>% group_by(side) %>% summarise(across(all_of(sc), ~ mean(.x, na.rm = TRUE)), .groups = "drop") %>%
      pivot_longer(all_of(sc), names_to = "sub", values_to = "m") %>% mutate(lab = sub_label(sub), m = ifelse(is.nan(m), NA, m))
    plot_ly(x, x = ~m, y = ~lab, color = ~side, colors = SIDE_COL(input$t4_comp), type = "bar", orientation = "h",
            text = ~paste0(side, ", ", lab, ": ", ifelse(is.na(m), "not reported", round(m, 2))), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Average sub-rating", range = c(0, 5)), yaxis = list(title = "", autorange = "reversed")) %>% style_plot()
  })
  output$t4_topics <- renderPlotly({
    dd <- topics_ok()
    doc <- filter_period(dd$doc_topics, input$period)
    doc <- doc %>% filter(is_focal %in% c(TRUE, "TRUE") | airline == input$t4_comp)
    validate(need(nrow(doc) > 0, "No reviews with topics for this pair."))
    doc$side <- ifelse(doc$airline == input$t4_comp, input$t4_comp, "Wizz Air")
    s <- topic_shares(doc, dd$labels, by = "side")
    plot_ly(s, x = ~share, y = ~label, color = ~side, colors = SIDE_COL(input$t4_comp), type = "bar", orientation = "h",
            text = ~paste0(side, ", ", label, ": ", pct(share)), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Average topic share", tickformat = ".0%"), yaxis = list(title = "", autorange = "reversed")) %>% style_plot()
  })
  complaints <- function(r, who) {
    x <- r %>% filter(side == who) %>% arrange(overall_rating, desc(review_date)) %>% head(10)
    datatable(x %>% transmute(Rating = overall_rating, Date = as.character(review_date), Title = title, Excerpt = substr(text, 1, 280)),
              rownames = FALSE, options = list(pageLength = 5, dom = "tp"))
  }
  output$t4_wizz <- renderDT(complaints(pair(), "Wizz Air"))
  output$t4_comp_tbl <- renderDT(complaints(pair(), input$t4_comp))

  # ---- Tab 5: notes for users
  output$t5 <- renderUI({
    r <- d()$reviews
    rng <- if (!is.null(r) && any(!is.na(r$review_date))) paste(format(range(r$review_date, na.rm = TRUE), "%Y-%m-%d"), collapse = " to ") else "n/a"
    layout_columns(col_widths = c(6, 6),
      card(card_header("Source and scope"),
        tags$ul(
          tags$li("Source: the course's replica review site (appliedmarketinganalytics.com/UGC), reviews collected in March 2023. Wizz Air is not involved in this teaching case."),
          tags$li("Economy class only. 13 airlines: Wizz Air, 6 competing low-cost carriers, 6 network carriers (see config/airlines.csv)."),
          tags$li(paste0("Review dates in the loaded data: ", rng, ". Post-Covid = flights from mid-2021 onward; pre-Covid is the reference.")),
          tags$li("Satisfied: rating of 7 or more out of 10. Dissatisfied: rating of 4 or less. Neutral: all other ratings.")),
        h6("Sample sizes (selected period)"), DTOutput("t5_counts")),
      card(card_header("Reading the figures"),
        h6("What the figures can tell"),
        tags$ul(tags$li("How passengers who wrote a review judge Wizz Air compared with other airlines."),
                tags$li("Which subjects come up in reviews, and which are associated with higher or lower ratings."),
                tags$li("Positioning differences between groups (low-cost and network).")),
        h6("What they cannot tell"),
        tags$ul(tags$li("The satisfaction of all passengers: only those who post a review are observed."),
                tags$li("Causation: the simulation and the regressions describe associations."),
                tags$li("Fine-grained trends: some airline and period cells have few reviews, and an average based on few reviews is unstable.")),
        h6("Limitations"),
        tags$ul(tags$li("Self-selection: travellers who write reviews do not represent all travellers."),
                tags$li("Extreme opinions: very positive or very negative reviews are over-represented."),
                tags$li("Missing sub-ratings: low-cost carriers do not always offer entertainment, wifi or meals, so sub-rating averages are not always comparable."),
                tags$li("Data come from a replica platform at one point in time (March 2023); the figures do not describe the airline's current situation."),
                tags$li("Topics come from a statistical model: their labels are an interpretation.")),
        h6("Refreshing the data"),
        p("The app prepares no data. To include new reviews, rerun R/01_crawl.R then R/02_clean.R and the topic analysis, then click \"Reload data\" (details in app/README.md).")))
  })
  output$t5_counts <- renderDT({
    r <- rev_p()
    x <- r %>% group_by(Airline = airline) %>% summarise(Reviews = n(), `With date` = sum(!is.na(review_date)),
           `With complete sub-ratings` = sum(complete.cases(across(all_of(d()$sub_cols)))), .groups = "drop") %>% arrange(desc(Reviews))
    datatable(x, rownames = FALSE, options = list(pageLength = 15, dom = "t"))
  })

  # ---- Simulation
  drivers <- reactive({ dr <- d()$drivers; if (is.null(dr)) NULL else dr %>% arrange(topic) })
  output$sim_sliders <- renderUI({
    dr <- drivers()
    if (is.null(dr)) return(div(class = "callout", "outputs/topics/topic_drivers.csv is missing: the simulation is unavailable."))
    lapply(seq_len(nrow(dr)), function(i) sliderInput(paste0("sim_", dr$topic[i]),
      label = paste0(dr$label[i], " (coefficient ", sprintf("%+.2f", dr$coef[i]), " rating pt per 10 pt of share)"),
      min = -20, max = 20, value = if (dr$topic[i] == 10) -9 else 0, step = 1, post = " pt"))
  })
  observeEvent(input$sim_reset, { dr <- drivers(); for (t in dr$topic) updateSliderInput(session, paste0("sim_", t), value = 0) })
  sim <- reactive({
    dr <- drivers(); validate(need(!is.null(dr), "Data unavailable: outputs/topics/topic_drivers.csv is missing."))
    w <- wizz_p(); validate(need(nrow(w) > 0, "No Wizz Air reviews in this period."))
    delta <- vapply(dr$topic, function(t) (input[[paste0("sim_", t)]] %||% 0) / 100, numeric(1))
    # The coefficients in topic_drivers.csv are expressed per 10 points of share (see outputs/topics/METHOD.md):
    # a change of `delta` (as a fraction, 0.09 = 9 points) is therefore worth coef x delta x 10.
    dr$contrib <- dr$coef * delta * 10; dr$delta <- delta
    base <- mean(w$overall_rating); pred <- min(10, max(1, base + sum(dr$contrib)))
    se <- if ("se" %in% names(dr)) sqrt(sum((dr$se * delta * 10)^2, na.rm = TRUE)) else NA_real_
    list(dr = dr, base = base, pred = pred, se = se)
  })
  output$sim_base <- renderText(paste0(fmt1(sim()$base), " / 10"))
  output$sim_pred <- renderText(paste0(fmt1(sim()$pred), " / 10"))
  output$sim_delta <- renderText({ s <- sim(); paste0(sprintf("%+.2f", s$pred - s$base), " pt") })
  output$sim_plot <- renderPlotly({
    dr <- sim()$dr %>% arrange(contrib) %>% mutate(label = factor(label, levels = label))
    plot_ly(dr, x = ~contrib, y = ~label, type = "bar", orientation = "h", marker = list(color = ifelse(dr$contrib < 0, "#C0392B", "#1B7F79")),
            text = ~paste0(label, "<br>share change: ", sprintf("%+.0f", 100 * delta), " pt<br>contribution: ", sprintf("%+.2f", contrib), " rating pt"), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = "Contribution to the rating (points)"), yaxis = list(title = "")) %>% style_plot()
  })
  output$sim_caveats <- renderUI({
    s <- sim(); dr <- s$dr
    ns <- dr$label[!is.na(dr$p_value) & dr$p_value > 0.05 & dr$delta != 0]
    tagList(
      if (!is.na(s$se) && s$se > 0) card_note(paste0("Indicative 95% range on the change (coefficients assumed independent): ± ", sprintf("%.2f", 1.96 * s$se), " pt.")),
      if (length(ns)) card_note(paste0("Caution: the estimated effect is not statistically significant (p > 0.05) for: ", paste(ns, collapse = ", "), ".")),
      card_note("Base: Wizz Air average rating over the chosen period. Only topics can be simulated, because the coefficient file contains no sub-ratings. The predicted rating is capped between 1 and 10."))
  })
}

shinyApp(ui, server)
