# Test numérique de la simulation : 9 points de moins sur le topic 10 doivent donner +0,27 point de note
# (coef du topic 10 = -0,297 par tranche de 10 points ; voir outputs/topics/METHOD.md).
# Usage (racine du projet) : Rscript tests/test_sim.R
suppressMessages({ library(shiny) })
setwd("app"); app <- source("app.R")$value
ok <- TRUE
testServer(app, {
  session$setInputs(period = "post_covid")
  zero <- setNames(as.list(rep(0, 10)), paste0("sim_", 1:10))
  do.call(session$setInputs, zero)
  session$setInputs(sim_10 = -9)
  s <- sim()
  coef10 <- s$dr$coef[s$dr$topic == 10]
  attendu <- coef10 * (-0.09) * 10
  obtenu <- s$pred - s$base
  cat(sprintf("coef T10 = %.4f ; attendu = %+.4f ; obtenu = %+.4f\n", coef10, attendu, obtenu))
  if (abs(attendu - obtenu) > 1e-6) { cat("ECHEC\n"); ok <<- FALSE } else cat("OK\n")
  session$setInputs(sim_10 = 0)
  s0 <- sim(); cat(sprintf("Tous les curseurs a 0 : variation = %+.4f (attendu 0)\n", s0$pred - s0$base))
})
if (!ok) quit(status = 1)
