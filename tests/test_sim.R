# Numerical test of the simulation: 9 points less on topic 10 must give +0.27 rating points
# (topic 10 coefficient = -0.297 per 10 points; see outputs/topics/METHOD.md).
# Usage (project root) : Rscript tests/test_sim.R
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
  expected <- coef10 * (-0.09) * 10
  obtained <- s$pred - s$base
  cat(sprintf("coef T10 = %.4f ; expected = %+.4f ; obtained = %+.4f\n", coef10, expected, obtained))
  if (abs(expected - obtained) > 1e-6) { cat("FAIL\n"); ok <<- FALSE } else cat("OK\n")
  session$setInputs(sim_10 = 0)
  s0 <- sim(); cat(sprintf("All sliders at 0: change = %+.4f (expected 0)\n", s0$pred - s0$base))
})
if (!ok) quit(status = 1)
