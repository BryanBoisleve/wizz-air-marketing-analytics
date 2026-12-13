# Dashboard de veille Wizz Air (Shiny).
# L'app ne prépare aucune donnée : elle lit data/clean/reviews.csv et outputs/ (voir docs/OUTPUT_CONTRACT.md).
# Lancement depuis la racine du projet : shiny::runApp("app")
# Racine des données : variable d'environnement WIZZ_DATA_ROOT (par défaut, la racine du projet).

library(shiny)
library(bslib)
library(plotly)
library(DT)
library(dplyr)
library(tidyr)

# ---- Configuration -------------------------------------------------------------------------
ROOT <- {
  r <- Sys.getenv("WIZZ_DATA_ROOT", unset = "")
  # runApp() se place dans app/ : un chemin relatif est donc interprété depuis la racine du projet (dossier parent)
  if (nzchar(r) && grepl("^(/|~|[A-Za-z]:)", r)) normalizePath(r, mustWork = FALSE)
  else if (nzchar(r)) normalizePath(file.path(getwd(), "..", r), mustWork = FALSE)
  else normalizePath(file.path(getwd(), ".."), mustWork = FALSE)
}
SAT_MIN <- 7   # satisfait : note >= 7
INSAT_MAX <- 4 # insatisfait : note <= 4

GROUP_LAB <- c(focal = "Wizz Air", low_cost = "Low-cost", network = "Compagnies réseau")
GROUP_COL <- c(focal = "#C6007E", low_cost = "#2A6F97", network = "#8A8F98")   # même palette que le deck
CAT_COL <- c(Insatisfait = "#C0392B", Neutre = "#C9CED6", Satisfait = "#1B7F79")
PERIOD_LAB <- c(all = "Toutes périodes", post_covid = "Post-Covid (mi-2021 et après)", pre_covid = "Pré-Covid (référence)")
SUB_LAB <- c(seat_comfort = "Confort du siège", cabin_staff_service = "Personnel de cabine",
             staff_service = "Personnel de cabine", ground_service = "Service au sol",
             value_for_money = "Rapport qualité-prix", food_beverages = "Repas et boissons",
             food_and_beverages = "Repas et boissons",
             inflight_entertainment = "Divertissement à bord", wifi_connectivity = "Wi-Fi et connectivité",
             wifi_and_connectivity = "Wi-Fi et connectivité")
GROUP_COL_LAB <- setNames(c("#C6007E", "#2A6F97", "#8A8F98"), c("Wizz Air", "Low-cost", "Compagnies réseau"))
# Étiquette d'une compagnie dans un axe plotly : Wizz Air en gras et en magenta
bold_wizz <- function(x) ifelse(x == "Wizz Air", "<b>Wizz Air</b>", x)

sub_label <- function(x) {
  k <- sub("^sub_", "", x)
  out <- unname(SUB_LAB[k])
  fallback <- tools::toTitleCase(gsub("_", " ", k))
  ifelse(is.na(out), fallback, out)
}

# ---- Lecture des données (aucune préparation, lecture seule) ----------------------------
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
    # Le brief demande la classe Economy uniquement (même base que toutes les analyses).
    if ("cabin" %in% names(rev)) rev <- rev[!is.na(rev$cabin) & rev$cabin == "Economy", , drop = FALSE]
    rev$cat <- factor(ifelse(rev$overall_rating >= SAT_MIN, "Satisfait",
                             ifelse(rev$overall_rating <= INSAT_MAX, "Insatisfait", "Neutre")),
                      levels = c("Insatisfait", "Neutre", "Satisfait"))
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

# ---- Utilitaires -------------------------------------------------------------------------
filter_period <- function(df, per) if (is.null(df) || per == "all" || !"period" %in% names(df)) df else df[!is.na(df$period) & df$period == per, , drop = FALSE]
need_data <- function(x, what) validate(need(!is.null(x) && nrow(x) > 0, paste0("Données indisponibles : ", what, ".")))
MSG_REV <- "data/clean/reviews.csv est absent ou vide. Lancez R/01_crawl.R puis R/02_clean.R, puis rechargez les données."
MSG_TOP <- "un fichier de outputs/topics/ est absent (topic_labels, doc_topics, topic_drivers, importance_performance ou topic_examples). Lancez l'analyse des topics puis rechargez les données"

fmt1 <- function(x) ifelse(is.na(x), "n/d", formatC(x, format = "f", digits = 1, decimal.mark = ","))
pct <- function(x) ifelse(is.na(x), "n/d", paste0(formatC(100 * x, format = "f", digits = 0), " %"))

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

# ---- Interface ---------------------------------------------------------------------------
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
    div(selectInput("period", "Période analysée", choices = setNames(names(PERIOD_LAB), PERIOD_LAB), selected = "post_covid", width = "100%"),
        actionButton("reload", "Recharger les données", class = "btn-outline-primary btn-sm", style = "margin-top: 4px;")),
    value_box("Note moyenne Wizz Air", textOutput("kpi_mean"), textOutput("kpi_mean_sub"), theme = "primary", height = "122px"),
    value_box("Part d'insatisfaits", textOutput("kpi_unsat"), textOutput("kpi_unsat_sub"), theme = "secondary", height = "122px"),
    value_box("Écart avec les low-cost", textOutput("kpi_gap"), textOutput("kpi_gap_sub"), theme = "secondary", height = "122px")))

ui <- page_navbar(
  title = "Wizz Air : veille avis passagers", theme = theme, header = header_ui, lang = "fr", fillable = FALSE,
  nav_panel("Vue marché",
    layout_sidebar(sidebar = sidebar(width = 280,
        checkboxGroupInput("t1_groups", "Groupes", choices = setNames(names(GROUP_LAB), GROUP_LAB), selected = names(GROUP_LAB)),
        selectizeInput("t1_airlines", "Compagnies (vide = toutes)", choices = NULL, multiple = TRUE),
        card_note("Les filtres de groupe et de compagnie s'appliquent à cet onglet. La période se règle en haut de page.")),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Volume d'avis par compagnie"), plotlyOutput("t1_vol", height = "340px")),
        card(card_header("Parts de satisfaits, neutres et insatisfaits"), plotlyOutput("t1_share", height = "340px"))),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Distribution des notes globales par groupe (part des avis)"), plotlyOutput("t1_dist", height = "320px")),
        card(card_header("Avis par trimestre"), plotlyOutput("t1_time", height = "320px"))),
      card(card_header("Synthèse par compagnie"), DTOutput("t1_table")))),
  nav_panel("Positionnement",
    layout_sidebar(sidebar = sidebar(width = 280,
        selectizeInput("t2_airlines", "Compagnies (vide = toutes)", choices = NULL, multiple = TRUE),
        uiOutput("t2_method_ui"),
        card_note("La carte et la heatmap respectent la période choisie en haut de page.")),
      uiOutput("t2_map_note"),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Carte de positionnement (ACP)"), plotlyOutput("t2_map", height = "460px")),
        card(card_header("Heatmap des sous-notes moyennes (sur 5)"), plotlyOutput("t2_heat", height = "460px"))),
      card_note("Une case vide signifie que la compagnie ne propose pas cette sous-note ou qu'aucun avis ne la renseigne."))),
  nav_panel("Topics et moteurs",
    layout_sidebar(sidebar = sidebar(width = 280,
        selectizeInput("t3_airlines", "Compagnies pour les parts de topics (vide = toutes)", choices = NULL, multiple = TRUE),
        selectInput("t3_topic", "Topic pour les avis d'exemple", choices = NULL),
        selectInput("t3_ex_airline", "Filtrer les exemples par compagnie", choices = "Toutes"),
        card_note("Les modèles ne sont pas recalculés ici : le dashboard lit les fichiers de outputs/topics/.")),
      layout_columns(col_widths = c(7, 5),
        card(card_header("Parts de topics par compagnie"), plotlyOutput("t3_shares", height = "420px")),
        card(card_header("Importance des moteurs : effet sur la note pour +10 pt de part"), plotlyOutput("t3_drivers", height = "420px"))),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Matrice importance-performance, Wizz Air"), plotlyOutput("t3_ip", height = "420px"),
             uiOutput("t3_ip_legend"),
             card_note("Axe horizontal : importance du topic pour la note. Axe vertical : part Wizz Air moins part des concurrents. Une couleur rouge signale un topic associé à une note plus basse : s'il est au-dessus de zéro, Wizz Air en parle davantage que ses concurrents.")),
        card(card_header("Termes principaux par topic"), DTOutput("t3_terms"))),
      card(card_header("Avis d'exemple"), DTOutput("t3_examples")))),
  nav_panel("Face-à-face",
    layout_sidebar(sidebar = sidebar(width = 280,
        selectInput("t4_comp", "Concurrent", choices = NULL),
        card_note("Wizz Air est comparée au concurrent choisi sur la période définie en haut de page.")),
      uiOutput("t4_head"),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Distribution des notes globales (part des avis)"), plotlyOutput("t4_dist", height = "320px")),
        card(card_header("Sous-notes moyennes (sur 5)"), plotlyOutput("t4_subs", height = "320px"))),
      card(card_header("Parts de topics"), plotlyOutput("t4_topics", height = "340px")),
      layout_columns(col_widths = c(6, 6),
        card(card_header("Plaintes typiques : Wizz Air (avis les moins bien notés)"), DTOutput("t4_wizz")),
        card(card_header("Plaintes typiques : le concurrent (avis les moins bien notés)"), DTOutput("t4_comp_tbl"))))),
  nav_panel("Simulation",
    layout_sidebar(sidebar = sidebar(width = 360,
        h6("Variation de la part de chaque topic dans les avis Wizz Air (points de pourcentage)"),
        uiOutput("sim_sliders"),
        actionButton("sim_reset", "Remettre à zéro", class = "btn-outline-secondary btn-sm")),
      div(class = "callout", strong("Association, pas causalité. "),
          "La note prédite additionne les coefficients de la régression des notes sur les parts de topics (outputs/topics/topic_drivers.csv). ",
          "Elle décrit comment les avis des concurrents s'organisent autour de la note ; elle ne prouve pas qu'améliorer un sujet fasse monter la note d'autant. ",
          "Les variations de parts ne sont pas renormalisées (la somme des parts peut s'écarter de 100 %). ",
          "Scénario préréglé : ramener la part des annulations, remboursements et service client de Wizz Air au niveau des concurrentes (moins 9 points)."),
      layout_columns(col_widths = c(4, 4, 4), fill = FALSE,
        value_box("Note actuelle Wizz Air", textOutput("sim_base"), theme = "secondary", height = "110px"),
        value_box("Note prédite (indicative)", textOutput("sim_pred"), theme = "primary", height = "110px"),
        value_box("Variation", textOutput("sim_delta"), theme = "secondary", height = "110px")),
      card(card_header("Contribution de chaque topic à la variation de note"), plotlyOutput("sim_plot", height = "380px"),
           uiOutput("sim_caveats")))),
  nav_panel("Notes pour l'utilisateur", uiOutput("t5")),
  footer = div(class = "text-muted small text-center py-3", "Données : site réplique du cours, avis de mars 2023. Outil d'aide à la décision, à lire avec les limites de l'onglet Notes pour l'utilisateur.")
)

# ---- Serveur -----------------------------------------------------------------------------
server <- function(input, output, session) {
  store <- reactiveVal(load_all())
  observeEvent(input$reload, { store(load_all()); showNotification("Données rechargées.", type = "message") })
  d <- reactive(store())

  # Données filtrées par la période globale
  rev_p <- reactive({ r <- d()$reviews; need_data(r, MSG_REV); filter_period(r, input$period) })
  wizz_p <- reactive(rev_p() %>% filter(group == "focal"))
  per_lab <- reactive(c(all = "Toutes périodes", post_covid = "Post-Covid", pre_covid = "Pré-Covid")[[input$period]])

  # Mise à jour des listes de compagnies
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
    if (!is.null(e)) updateSelectInput(session, "t3_ex_airline", choices = c("Toutes", sort(unique(e$airline))))
  })

  # ---- En-tête : 3 chiffres clés
  kpis <- reactive({
    r <- d()$reviews
    if (is.null(r)) return(NULL)
    r <- filter_period(r, input$period)
    w <- r[r$group == "focal", ]; lc <- r[r$group == "low_cost", ]
    list(n_w = nrow(w), n_lc = nrow(lc), mean_w = mean(w$overall_rating), unsat_w = mean(w$overall_rating <= INSAT_MAX),
         mean_lc = mean(lc$overall_rating))
  })
  output$kpi_mean <- renderText({ k <- kpis(); if (is.null(k)) "n/d" else fmt1(k$mean_w) })
  output$kpi_mean_sub <- renderText({ k <- kpis(); if (is.null(k)) "Données absentes" else paste0(per_lab(), " · ", k$n_w, " avis") })
  output$kpi_unsat <- renderText({ k <- kpis(); if (is.null(k)) "n/d" else pct(k$unsat_w) })
  output$kpi_unsat_sub <- renderText({ k <- kpis(); if (is.null(k)) "Données absentes" else paste0(per_lab(), " · note de 4 ou moins (", k$n_w, " avis)") })
  output$kpi_gap <- renderText({ k <- kpis(); if (is.null(k)) "n/d" else { g <- k$mean_w - k$mean_lc; if (is.na(g)) "n/d" else paste0(ifelse(g > 0, "+", ""), fmt1(g), " pt") } })
  output$kpi_gap_sub <- renderText({ k <- kpis(); if (is.null(k)) "Données absentes" else paste0("Low-cost : ", fmt1(k$mean_lc), " sur 10 (", k$n_lc, " avis)") })

  # ---- Onglet 1 : vue marché
  t1 <- reactive({
    r <- rev_p() %>% filter(group %in% input$t1_groups)
    if (length(input$t1_airlines)) r <- r %>% filter(airline %in% input$t1_airlines)
    validate(need(nrow(r) > 0, "Aucun avis pour ces filtres."))
    r
  })
  output$t1_vol <- renderPlotly({
    x <- t1() %>% count(airline, group) %>% arrange(n) %>% mutate(airline = factor(airline, levels = airline),
                                                                  groupe = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)))
    plot_ly(x, x = ~n, y = ~airline, color = ~groupe, colors = GROUP_COL_LAB, type = "bar", orientation = "h",
            text = ~paste0(airline, " : ", n, " avis"), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = "Nombre d'avis"), yaxis = list(title = "")) %>% style_plot()
  })
  output$t1_share <- renderPlotly({
    x <- t1() %>% count(airline, cat) %>% group_by(airline) %>% mutate(p = n / sum(n)) %>% ungroup()
    ord <- x %>% filter(cat == "Satisfait") %>% arrange(p) %>% pull(airline)
    ord <- c(setdiff(unique(x$airline), ord), ord)
    x$airline <- factor(x$airline, levels = ord)
    plot_ly(x, x = ~p, y = ~airline, color = ~cat, colors = CAT_COL, type = "bar", orientation = "h",
            text = ~paste0(airline, ", ", cat, " : ", round(100 * p), " % (", n, " avis)"), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "stack", xaxis = list(title = "Part des avis", tickformat = ".0%"), yaxis = list(title = "")) %>% style_plot()
  })
  output$t1_dist <- renderPlotly({
    x <- t1() %>% mutate(note = round(overall_rating)) %>% count(group, note) %>% group_by(group) %>% mutate(p = n / sum(n)) %>% ungroup() %>%
      mutate(groupe = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)))
    plot_ly(x, x = ~note, y = ~p, color = ~groupe, colors = GROUP_COL_LAB, type = "bar",
            text = ~paste0(groupe, ", note ", note, " : ", round(100 * p), " %"), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Note globale", dtick = 1), yaxis = list(title = "Part des avis", tickformat = ".0%")) %>% style_plot()
  })
  output$t1_time <- renderPlotly({
    r <- t1() %>% filter(!is.na(review_date))
    validate(need(nrow(r) > 0, "Aucune date disponible pour ces avis."))
    m <- as.integer(format(r$review_date, "%m"))
    r$trim <- as.Date(sprintf("%s-%02d-01", format(r$review_date, "%Y"), (m - 1) %/% 3 * 3 + 1))
    x <- r %>% count(trim, group) %>% mutate(groupe = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)))
    plot_ly(x, x = ~trim, y = ~n, color = ~groupe, colors = GROUP_COL_LAB, type = "scatter", mode = "lines+markers",
            text = ~paste0(groupe, " : ", n, " avis"), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = ""), yaxis = list(title = "Avis par trimestre")) %>% style_plot()
  })
  output$t1_table <- renderDT({
    x <- t1() %>% group_by(Compagnie = airline, Groupe = GROUP_LAB[group]) %>%
      summarise(Avis = n(), `Note moyenne` = round(mean(overall_rating), 2),
                `Satisfaits (%)` = round(100 * mean(cat == "Satisfait")), `Neutres (%)` = round(100 * mean(cat == "Neutre")),
                `Insatisfaits (%)` = round(100 * mean(cat == "Insatisfait")), .groups = "drop") %>% arrange(desc(`Note moyenne`))
    datatable(x, rownames = FALSE, options = list(pageLength = 15, dom = "tp"))
  })

  # ---- Onglet 2 : positionnement
  output$t2_method_ui <- renderUI({
    if (!is.null(d()$pca)) radioButtons("t2_method", "Méthode de la carte",
        choices = c("ACP relative (fichier)" = "pca_relative", "Moyennes simples (fichier)" = "means"), selected = "pca_relative")
    else card_note("outputs/positioning/pca_scores.csv est absent : l'ACP est calculée à la volée sur les moyennes de sous-notes.")
  })
  pos_sel <- reactive({ r <- rev_p(); if (length(input$t2_airlines)) r <- r %>% filter(airline %in% input$t2_airlines); r })
  map_data <- reactive({
    p <- d()$pca; method <- input$t2_method %||% "pca_relative"
    if (!is.null(p)) {
      x <- p %>% filter(period == input$period, method == !!method)
      if (length(input$t2_airlines)) x <- x %>% filter(airline %in% input$t2_airlines)
      if (nrow(x) >= 3) return(list(df = x, src = "fichier", note = NULL))
    }
    r <- pos_sel(); sc <- d()$sub_cols
    validate(need(length(sc) >= 2, "Pas assez de sous-notes pour une carte."))
    m <- r %>% group_by(airline, group) %>% summarise(across(all_of(sc), ~ mean(.x, na.rm = TRUE)), .groups = "drop")
    mat <- as.matrix(m[sc]); mat[is.nan(mat)] <- NA
    keep <- colSums(is.na(mat)) == 0
    mat <- mat[, keep, drop = FALSE]
    validate(need(ncol(mat) >= 2 && nrow(mat) >= 3, "Pas assez de compagnies ou de sous-notes communes pour calculer une ACP à la volée."))
    pc <- prcomp(mat, scale. = TRUE)
    list(df = data.frame(airline = m$airline, group = m$group, x = pc$x[, 1], y = pc$x[, 2]), src = "volée",
         note = paste0("ACP calculée à la volée sur les sous-notes communes à toutes les compagnies affichées : ",
                       paste(sub_label(sc[keep]), collapse = ", "), ". Variance expliquée par les deux axes : ",
                       round(100 * sum(pc$sdev[1:2]^2) / sum(pc$sdev^2)), " %."))
  })
  output$t2_map_note <- renderUI({
    m <- tryCatch(map_data(), error = function(e) NULL)
    if (!is.null(m) && !is.null(m$note)) div(class = "callout", m$note)
    else if (!is.null(m)) card_note("Carte lue dans outputs/positioning/pca_scores.csv.")
  })
  output$t2_map <- renderPlotly({
    m <- map_data()$df %>% mutate(groupe = factor(unname(GROUP_LAB[group]), levels = names(GROUP_COL_LAB)), is_w = group == "focal") %>% arrange(x)
    # étiquettes alternées au-dessus et en dessous des points pour limiter les chevauchements
    # placement glouton : au-dessus par défaut, en dessous puis à droite si un voisin proche occupe déjà la place
    xr <- diff(range(m$x)); yr <- diff(range(m$y)); if (!is.finite(xr) || xr == 0) xr <- 1; if (!is.finite(yr) || yr == 0) yr <- 1
    m$pos <- "top center"
    for (i in seq_len(nrow(m))) {
      near <- which(seq_len(nrow(m)) < i & abs(m$x - m$x[i]) < .22 * xr & abs(m$y - m$y[i]) < .16 * yr)
      if (m$is_w[i]) next
      if (any(m$pos[near] == "top center")) m$pos[i] <- "bottom center"
      if (any(m$pos[near] == "top center") && any(m$pos[near] == "bottom center")) m$pos[i] <- "middle right"
    }
    m$lab <- ifelse(m$is_w, "<b>Wizz Air</b>", m$airline); m$sz <- ifelse(m$is_w, 20, 12)
    plot_ly(m, x = ~x, y = ~y, color = ~groupe, colors = GROUP_COL_LAB, type = "scatter", mode = "markers+text", text = ~lab,
            textposition = ~pos, textfont = list(size = 12), marker = list(size = ~sz, line = list(color = "white", width = 1.5)),
            hoverinfo = "text", hovertext = ~paste0(airline, " (", groupe, ")")) %>%
      layout(xaxis = list(title = "Axe 1", zeroline = TRUE, zerolinecolor = "#C9CED6", gridcolor = "#EEF0F4"),
             yaxis = list(title = "Axe 2", zeroline = TRUE, zerolinecolor = "#C9CED6", gridcolor = "#EEF0F4")) %>% style_plot()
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
      validate(need(length(sc) > 0, "Aucune sous-note disponible."))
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
            hovertemplate = "%{x}<br>%{y} : %{z:.2f}<extra></extra>", colorbar = list(title = "Note")) %>%
      layout(annotations = lapply(seq_len(nrow(ann)), function(k) list(x = colnames(z)[ann$j[k]], y = rownames(z)[ann$i[k]],
               text = sprintf("%.1f", z[ann$i[k], ann$j[k]]), showarrow = FALSE, font = list(size = 11,
               color = ifelse(z[ann$i[k], ann$j[k]] > 3.8, "white", "#222")))),
             xaxis = list(title = "", tickangle = -40, tickmode = "array", tickvals = colnames(z), ticktext = bold_wizz(colnames(z))),
             yaxis = list(title = "", autorange = "reversed", automargin = TRUE)) %>% style_plot()
  })

  # ---- Onglet 3 : topics et moteurs
  topics_ok <- reactive({
    dd <- d()
    validate(need(!is.null(dd$labels) && !is.null(dd$doc_topics) && !is.null(dd$drivers), paste0("Données indisponibles : ", MSG_TOP, ".")))
    dd
  })
  output$t3_shares <- renderPlotly({
    dd <- topics_ok()
    doc <- filter_period(dd$doc_topics, input$period)
    if (length(input$t3_airlines)) doc <- doc %>% filter(airline %in% input$t3_airlines)
    validate(need(nrow(doc) > 0, "Aucun avis avec topics pour ces filtres."))
    s <- topic_shares(doc, dd$labels) %>% arrange(topic)
    # compagnies en colonnes (Wizz Air d'abord, puis low-cost, puis réseau), topics en lignes
    gmap <- doc %>% distinct(airline, group)
    ord <- gmap$airline[order(match(gmap$group, c("focal", "low_cost", "network")), gmap$airline)]
    z <- s %>% select(airline, label, share) %>% pivot_wider(names_from = airline, values_from = share)
    mat <- as.matrix(z[-1]); rownames(mat) <- z$label
    mat <- mat[, intersect(ord, colnames(mat)), drop = FALSE]
    ann <- expand.grid(i = seq_len(nrow(mat)), j = seq_len(ncol(mat)))
    mx <- max(mat, na.rm = TRUE)
    plot_ly(x = colnames(mat), y = rownames(mat), z = mat, type = "heatmap", colors = "Purples",
            hovertemplate = "%{y}<br>%{x} : %{z:.1%}<extra></extra>", colorbar = list(title = "Part", tickformat = ".0%")) %>%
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
            text = ~paste0(label, "<br>effet : ", round(coef, 2), " pt de note pour +10 pt de part<br>p = ", signif(p_value, 2)), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = "", zerolinecolor = "#8A8F98"),
             yaxis = list(title = "", automargin = TRUE, tickfont = list(size = 11))) %>% style_plot()
  })
  output$t3_ip <- renderPlotly({
    dd <- topics_ok(); validate(need(!is.null(dd$ip), paste0("Données indisponibles : ", MSG_TOP, ".")))
    x <- dd$ip %>% left_join(dd$drivers[, c("topic", "coef")], by = "topic")
    x$sens <- ifelse(x$coef < 0, "Associé à une note plus basse", "Associé à une note plus haute")
    mx <- median(x$importance, na.rm = TRUE)
    plot_ly(x, x = ~importance, y = ~gap, color = ~sens, colors = c("Associé à une note plus basse" = "#C0392B", "Associé à une note plus haute" = "#1B7F79"),
            type = "scatter", mode = "markers+text", text = ~paste0("T", topic), textposition = "top center", textfont = list(size = 12),
            marker = list(size = ~pmax(10, 120 * wizz_share), sizemode = "diameter", opacity = .75), hoverinfo = "text",
            hovertext = ~paste0(label, "<br>Part Wizz Air : ", pct(wizz_share), "<br>Part concurrents : ", pct(competitor_share),
                                "<br>Importance : ", round(importance, 2))) %>%
      layout(shapes = list(list(type = "line", x0 = mx, x1 = mx, y0 = 0, y1 = 1, yref = "paper", line = list(dash = "dot", color = "#999")),
                           list(type = "line", x0 = 0, x1 = 1, xref = "paper", y0 = 0, y1 = 0, line = list(dash = "dot", color = "#999"))),
             xaxis = list(title = "Importance (0 à 1)"), yaxis = list(title = "Part Wizz Air moins part concurrents", tickformat = ".0%")) %>% style_plot()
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
    names(l) <- c(topic = "Topic", label = "Libellé", top_terms = "Termes principaux")[names(l)]
    datatable(l, rownames = FALSE, options = list(pageLength = 10, dom = "tp", scrollX = TRUE,
              columnDefs = list(list(width = "170px", targets = 1), list(width = "260px", targets = 2))))
  })
  output$t3_examples <- renderDT({
    dd <- topics_ok(); validate(need(!is.null(dd$examples), paste0("Données indisponibles : ", MSG_TOP, ".")))
    e <- dd$examples %>% filter(topic == as.integer(input$t3_topic %||% dd$labels$topic[1]))
    if (!is.null(input$t3_ex_airline) && input$t3_ex_airline != "Toutes") e <- e %>% filter(airline == input$t3_ex_airline)
    validate(need(nrow(e) > 0, "Aucun avis d'exemple pour ce topic et cette compagnie."))
    datatable(e %>% transmute(Compagnie = airline, Note = overall_rating, Extrait = excerpt), rownames = FALSE, options = list(pageLength = 6, dom = "tp"))
  })

  # ---- Onglet 4 : face-à-face
  pair <- reactive({
    validate(need(!is.null(input$t4_comp) && nzchar(input$t4_comp), "Choisissez un concurrent."))
    r <- rev_p() %>% filter(group == "focal" | airline == input$t4_comp)
    r$side <- ifelse(r$group == "focal", "Wizz Air", input$t4_comp)
    validate(need(any(r$side == "Wizz Air") && any(r$side != "Wizz Air"), "Pas d'avis pour l'une des deux compagnies sur cette période."))
    r
  })
  SIDE_COL <- function(comp) setNames(c("#C6007E", "#2A6F97"), c("Wizz Air", comp))
  output$t4_head <- renderUI({
    r <- pair(); s <- r %>% group_by(side) %>% summarise(n = n(), m = mean(overall_rating), u = mean(cat == "Insatisfait"), s = mean(cat == "Satisfait"))
    boxes <- lapply(seq_len(nrow(s)), function(i)
      value_box(s$side[i], paste0(fmt1(s$m[i]), " / 10"), paste0(s$n[i], " avis, ", pct(s$s[i]), " de satisfaits, ", pct(s$u[i]), " d'insatisfaits"),
                theme = ifelse(s$side[i] == "Wizz Air", "primary", "secondary"), height = "120px"))
    do.call(layout_columns, c(list(col_widths = c(6, 6), fill = FALSE), boxes))
  })
  output$t4_dist <- renderPlotly({
    r <- pair(); x <- r %>% mutate(note = round(overall_rating)) %>% count(side, note) %>% group_by(side) %>% mutate(p = n / sum(n)) %>% ungroup()
    plot_ly(x, x = ~note, y = ~p, color = ~side, colors = SIDE_COL(input$t4_comp), type = "bar",
            text = ~paste0(side, ", note ", note, " : ", round(100 * p), " %"), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Note globale", dtick = 1), yaxis = list(title = "Part des avis", tickformat = ".0%")) %>% style_plot()
  })
  output$t4_subs <- renderPlotly({
    r <- pair(); sc <- d()$sub_cols; validate(need(length(sc) > 0, "Aucune sous-note disponible."))
    x <- r %>% group_by(side) %>% summarise(across(all_of(sc), ~ mean(.x, na.rm = TRUE)), .groups = "drop") %>%
      pivot_longer(all_of(sc), names_to = "sub", values_to = "m") %>% mutate(lab = sub_label(sub), m = ifelse(is.nan(m), NA, m))
    plot_ly(x, x = ~m, y = ~lab, color = ~side, colors = SIDE_COL(input$t4_comp), type = "bar", orientation = "h",
            text = ~paste0(side, ", ", lab, " : ", ifelse(is.na(m), "non renseignée", round(m, 2))), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Sous-note moyenne", range = c(0, 5)), yaxis = list(title = "", autorange = "reversed")) %>% style_plot()
  })
  output$t4_topics <- renderPlotly({
    dd <- topics_ok()
    doc <- filter_period(dd$doc_topics, input$period)
    doc <- doc %>% filter(is_focal %in% c(TRUE, "TRUE") | airline == input$t4_comp)
    validate(need(nrow(doc) > 0, "Aucun avis avec topics pour cette paire."))
    doc$side <- ifelse(doc$airline == input$t4_comp, input$t4_comp, "Wizz Air")
    s <- topic_shares(doc, dd$labels, by = "side")
    plot_ly(s, x = ~share, y = ~label, color = ~side, colors = SIDE_COL(input$t4_comp), type = "bar", orientation = "h",
            text = ~paste0(side, ", ", label, " : ", pct(share)), hoverinfo = "text", textposition = "none") %>%
      layout(barmode = "group", xaxis = list(title = "Part moyenne du topic", tickformat = ".0%"), yaxis = list(title = "", autorange = "reversed")) %>% style_plot()
  })
  complaints <- function(r, who) {
    x <- r %>% filter(side == who) %>% arrange(overall_rating, desc(review_date)) %>% head(10)
    datatable(x %>% transmute(Note = overall_rating, Date = as.character(review_date), Titre = title, Extrait = substr(text, 1, 280)),
              rownames = FALSE, options = list(pageLength = 5, dom = "tp"))
  }
  output$t4_wizz <- renderDT(complaints(pair(), "Wizz Air"))
  output$t4_comp_tbl <- renderDT(complaints(pair(), input$t4_comp))

  # ---- Onglet 5 : notes pour l'utilisateur
  output$t5 <- renderUI({
    r <- d()$reviews
    rng <- if (!is.null(r) && any(!is.na(r$review_date))) paste(format(range(r$review_date, na.rm = TRUE), "%d/%m/%Y"), collapse = " au ") else "n/d"
    layout_columns(col_widths = c(6, 6),
      card(card_header("Source et périmètre"),
        tags$ul(
          tags$li("Source : site d'avis réplique du cours (appliedmarketinganalytics.com/UGC), avis collectés en mars 2023. Wizz Air n'est pas impliquée dans ce cas pédagogique."),
          tags$li("Classe Economy uniquement. 13 compagnies : Wizz Air, 6 low-cost concurrentes, 6 compagnies réseau (voir config/airlines.csv)."),
          tags$li(paste0("Dates des avis dans les données chargées : ", rng, ". Post-Covid = vols de mi-2021 et après ; pré-Covid sert de référence.")),
          tags$li("Satisfait : note de 7 ou plus sur 10. Insatisfait : note de 4 ou moins. Neutre : les autres notes.")),
        h6("Tailles d'échantillon (période sélectionnée)"), DTOutput("t5_counts")),
      card(card_header("Lecture des chiffres"),
        h6("Ce que les chiffres peuvent dire"),
        tags$ul(tags$li("Comment les passagers qui ont écrit un avis jugent Wizz Air par rapport aux autres compagnies."),
                tags$li("Quels sujets reviennent dans les avis, et lesquels sont associés à de meilleures ou de moins bonnes notes."),
                tags$li("Les écarts de positionnement entre groupes (low-cost et réseau).")),
        h6("Ce qu'ils ne peuvent pas dire"),
        tags$ul(tags$li("La satisfaction de l'ensemble des passagers : seuls ceux qui postent un avis sont observés."),
                tags$li("Une causalité : la simulation et les régressions décrivent des associations."),
                tags$li("Des évolutions fines : certaines cases de compagnie et de période ont peu d'avis ; une moyenne sur peu d'avis est instable.")),
        h6("Limites"),
        tags$ul(tags$li("Auto-sélection : les voyageurs qui écrivent ne représentent pas tous les voyageurs."),
                tags$li("Opinions extrêmes : les avis très positifs ou très négatifs sont sur-représentés."),
                tags$li("Sous-notes manquantes : les low-cost ne proposent pas toujours le divertissement, le wifi ou les repas ; les moyennes de sous-notes ne sont pas toujours comparables."),
                tags$li("Données d'une plateforme réplique, à un instant donné (mars 2023) ; les chiffres ne décrivent pas la situation actuelle de la compagnie."),
                tags$li("Les topics viennent d'un modèle statistique : leurs libellés sont une interprétation.")),
        h6("Rafraîchir les données"),
        p("L'application ne prépare aucune donnée. Pour intégrer de nouveaux avis, relancez R/01_crawl.R puis R/02_clean.R et l'analyse des topics, puis cliquez sur « Recharger les données » (détails dans app/README.md).")))
  })
  output$t5_counts <- renderDT({
    r <- rev_p()
    x <- r %>% group_by(Compagnie = airline) %>% summarise(Avis = n(), `Avec date` = sum(!is.na(review_date)),
           `Avec sous-notes complètes` = sum(complete.cases(across(all_of(d()$sub_cols)))), .groups = "drop") %>% arrange(desc(Avis))
    datatable(x, rownames = FALSE, options = list(pageLength = 15, dom = "t"))
  })

  # ---- Simulation
  drivers <- reactive({ dr <- d()$drivers; if (is.null(dr)) NULL else dr %>% arrange(topic) })
  output$sim_sliders <- renderUI({
    dr <- drivers()
    if (is.null(dr)) return(div(class = "callout", "outputs/topics/topic_drivers.csv est absent : la simulation est indisponible."))
    lapply(seq_len(nrow(dr)), function(i) sliderInput(paste0("sim_", dr$topic[i]),
      label = paste0(dr$label[i], " (coefficient ", sprintf("%+.2f", dr$coef[i]), " pt de note par tranche de 10 pt de part)"),
      min = -20, max = 20, value = if (dr$topic[i] == 10) -9 else 0, step = 1, post = " pt"))
  })
  observeEvent(input$sim_reset, { dr <- drivers(); for (t in dr$topic) updateSliderInput(session, paste0("sim_", t), value = 0) })
  sim <- reactive({
    dr <- drivers(); validate(need(!is.null(dr), "Données indisponibles : outputs/topics/topic_drivers.csv est absent."))
    w <- wizz_p(); validate(need(nrow(w) > 0, "Aucun avis Wizz Air sur cette période."))
    delta <- vapply(dr$topic, function(t) (input[[paste0("sim_", t)]] %||% 0) / 100, numeric(1))
    # Les coefficients de topic_drivers.csv sont exprimés par tranche de 10 points de part (voir outputs/topics/METHOD.md) :
    # un changement de `delta` (en fraction, 0,09 = 9 points) vaut donc coef x delta x 10.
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
            text = ~paste0(label, "<br>variation de part : ", sprintf("%+.0f", 100 * delta), " pt<br>contribution : ", sprintf("%+.2f", contrib), " pt de note"), hoverinfo = "text", textposition = "none") %>%
      layout(xaxis = list(title = "Contribution à la note (points)"), yaxis = list(title = "")) %>% style_plot()
  })
  output$sim_caveats <- renderUI({
    s <- sim(); dr <- s$dr
    ns <- dr$label[!is.na(dr$p_value) & dr$p_value > 0.05 & dr$delta != 0]
    tagList(
      if (!is.na(s$se) && s$se > 0) card_note(paste0("Fourchette indicative à 95 % sur la variation (coefficients supposés indépendants) : ± ", sprintf("%.2f", 1.96 * s$se), " pt.")),
      if (length(ns)) card_note(paste0("Attention : l'effet estimé n'est pas statistiquement significatif (p > 0,05) pour : ", paste(ns, collapse = ", "), ".")),
      card_note("Base : note moyenne Wizz Air sur la période choisie. Seuls les topics sont simulables, car le fichier de coefficients ne contient pas de sous-notes. La note prédite est bornée entre 1 et 10."))
  })
}

shinyApp(ui, server)
