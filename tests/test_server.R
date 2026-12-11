# Test des sorties du serveur sans navigateur. Usage (racine du projet) : WIZZ_DATA_ROOT=tests/fake Rscript tests/test_server.R
suppressMessages({ library(shiny) })
setwd("app"); app <- source("app.R")$value
outs <- c("kpi_mean","kpi_mean_sub","kpi_unsat","kpi_gap","kpi_gap_sub","t1_vol","t1_share","t1_dist","t1_time","t1_table",
  "t2_map","t2_heat","t2_map_note","t2_method_ui","t3_shares","t3_drivers","t3_ip","t3_terms","t3_examples",
  "t4_head","t4_dist","t4_subs","t4_topics","t4_wizz","t4_comp_tbl","t5","t5_counts","sim_sliders","sim_base","sim_pred","sim_delta","sim_plot","sim_caveats")
testServer(app, {
  for (per in c("post_covid", "all", "pre_covid")) {
    session$setInputs(period = per, t1_groups = c("focal","low_cost","network"), t1_airlines = NULL, t2_airlines = NULL, t2_method = "pca_relative",
      t3_airlines = NULL, t3_topic = "1", t3_ex_airline = "Toutes", t4_comp = "Ryanair", sim_1 = -10, sim_3 = -5, sim_2 = 5)
    for (o in outs) {
      r <- tryCatch({ x <- output[[o]]; "ok" }, error = function(e) if (inherits(e, "shiny.silent.error")) paste("MESSAGE_UTILISATEUR:", conditionMessage(e)) else paste("ERREUR:", conditionMessage(e)))
      cat(sprintf("%-10s %-14s %s\n", per, o, substr(r, 1, 150)))
    }
  }
})
