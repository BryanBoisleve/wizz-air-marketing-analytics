# 08_make_deploy_bundle.R: builds deploy/, a self-contained copy of the dashboard (app + the few data files it reads)
# for hosting (shinyapps.io, Posit Connect Cloud...). Usage (project root): Rscript R/08_make_deploy_bundle.R
files <- c("data/clean/reviews.csv",
           "outputs/topics/topic_labels.csv", "outputs/topics/doc_topics.csv", "outputs/topics/topic_drivers.csv",
           "outputs/topics/importance_performance.csv", "outputs/topics/topic_examples.csv",
           "outputs/positioning/pca_scores.csv", "outputs/positioning/subrating_means.csv")
unlink("deploy", recursive = TRUE)
dir.create("deploy", showWarnings = FALSE)
stopifnot(file.copy("app/app.R", "deploy/app.R"))
for (f in files) {
  stopifnot(file.exists(f))
  dir.create(file.path("deploy", dirname(f)), recursive = TRUE, showWarnings = FALSE)
  stopifnot(file.copy(f, file.path("deploy", f)))
}
writeLines(c("Wizz Air passenger review monitor: standalone bundle.",
             "Run locally: shiny::runApp(\"deploy\"). Deploy: rsconnect::deployApp(\"deploy\") or Posit Connect Cloud (app file: deploy/app.R)."),
           "deploy/README.txt")
sz <- sum(file.info(list.files("deploy", recursive = TRUE, full.names = TRUE))$size)
cat(sprintf("deploy/ ready: %d files, %.1f MB\n", length(list.files("deploy", recursive = TRUE)), sz / 1e6))
