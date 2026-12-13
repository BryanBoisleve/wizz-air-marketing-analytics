# Topic model and satisfaction drivers: method

Script: `R/04_topics.R` (run `Rscript R/04_topics.R` from the project root; `set.seed(42)`; relative paths; about 16 minutes end to end on an 8-core Mac, 13 of them for `searchK`). Optional variable `TOPICS_USE_CACHE=1` to reuse `outputs/topics/cache/searchK.rds`. Package versions: `sessionInfo.txt`.

## 1. Corpus
- Reviews with `cabin == "Economy"` and a known overall rating, text and period: 14,223 reviews, of which 13,045 from the 12 competitors (training) and 1,178 from Wizz Air (projected onto the model, never used to estimate it).
- The model is trained on competitors, pre- and post-Covid (docs/ASSUMPTIONS.md: post-Covid alone has only 1,605 competitor reviews). The period is a covariate; results are read mainly for post-Covid.
- Text analysed: title + body. Generic titles "X customer review" (about 4,300 older reviews) are removed, because they only contain the airline name. The prefixes "Trip Verified |", "Not Verified |" and "✅ Verified Review |" are removed from the body.

## 2. Preprocessing (quanteda + SnowballC)
| Step | Choice | Reason |
|---|---|---|
| Tokenisation | lowercase, no punctuation, numbers, symbols or URLs; hyphens split ("check-in" gives check, in) | numbers (times, prices, flight numbers) fragment the vocabulary without carrying a theme |
| Stop words | quanteda English list | standard |
| Airlines and brands | Wizz, Ryanair, easyJet, Lufthansa, BA, KLM, alliances, etc. (68 forms) | otherwise topics form by airline rather than by subject; the brief asks for this |
| Places | all words of the standardised routes that appear at least 3 times (about 600 cities and IATA codes), minus a whitelist of common English words (nice, new, return, split, man...), plus countries and nationalities | same reason: avoid "Istanbul" or "London" topics |
| Filler words | flight, airline, fly, review, get, one, time, day, told, asked, via, etc.; a few Spanish and German function words found in rare reviews | present in almost every review, they dominate the topics without distinguishing them |
| Words under 3 letters | removed | mostly ambiguous abbreviations |
| Bigrams | adjacent pairs (not spanning a removed word, thanks to padding) present in at least 50 competitor reviews with pointwise mutual information >= 4 bits: 186 bigrams (file `bigrams_kept.csv`), for example customer_service, cabin_crew, leg_room, hand_luggage, priority_boarding, boarding_pass | keep together expressions whose meaning differs from the isolated words (customer service is not service) |
| Stemming | English Porter (SnowballC) after merging the bigrams | group delay, delayed, delays; the figures therefore show stems (luggag, servic) |
| Pruning | term kept if it appears in at least 25 reviews and at most 40% of competitor reviews | removes rare noise and terms present everywhere; final vocabulary 2,276 terms |
No review is excluded for having too short a text (threshold: 3 vocabulary terms).

## 3. Main model: STM
- `stm(K, prevalence = ~ s(overall_rating, df = 3) + group + period, init.type = "Spectral", seed = 42)`. The spline with 3 degrees of freedom allows a non-linear rating-topic link (ratings are bimodal). group = low_cost or network; period = pre_covid or post_covid.
- **Choice of K**: `searchK` for K = 6 to 16 (file `searchK_results.csv`, figure 1). Reading:
  - held-out likelihood and residuals improve monotonically with K (no clear elbow); they do not settle the choice alone;
  - semantic coherence falls with K (−75.2 at K = 6; −84.3 at K = 10; −85.8 at K = 12; −93.6 at K = 16);
  - exclusivity is flat between 8 and 12 (9.56 to 9.60).
  - K = 10 is the point where coherence stays close to K = 9 (−84.3 versus −82.3) with a better held-out likelihood (−6.522 versus −6.533). The K = 8 and K = 12 models were fitted (`alt_K_terms.csv`): K = 8 merges baggage fees with seat prices, and lost baggage with cabin baggage; K = 12 keeps the 10 themes (word-distribution correlation of 0.88 to 1.00 for 8 of them) and adds a "seat comfort, row" theme and a small "Covid rules (tests, masks)" theme, the latter not very exclusive. K = 10 is therefore the most interpretable compromise; K = 12 is a possible variant if one wants to isolate Covid rules.
- **Labelling**: from the 10 most probable terms, the FREX and LIFT terms (`topic_terms_detail.csv`) and the 3 most typical reviews (`topic_examples.csv`). Each label is tied to a signature term in the script: if a future run on other data moves the topics, the label becomes "Topic k (to relabel)" with a warning.

## 4. Topic proportions used (doc_topics.csv)
- The proportions of all reviews (competitors and Wizz Air) are estimated with `stm::fitNewDocuments` using the **"Average"** prevalence prior, with vocabulary and word distributions held fixed. Reason: the rating is a prevalence covariate; the model's theta therefore contain information about the rating through the prior, which would make the rating ~ topics regression circular. The two versions are very close (per-topic correlation 0.987 to 0.998, `robustness_lda_halfsample.csv`), and the regression with the "circular" theta gives almost identical coefficients (`topic_drivers_sensitivity.csv`, model theta_with_rating_prior_circular).
- Wizz Air: vocabulary aligned with `alignCorpus` to that of the model, then `fitNewDocuments`. Sensitivity: covariate-based prior (Wizz Air treated as low_cost, with its actual rating and period); the gaps change by less than 1.5 points (column gap_cov_prior of `importance_performance_detail.csv`).
- Share of a topic for a group = mean of the per-review proportions.

## 5. Robustness
- **LDA** (topicmodels, Gibbs, same K, same matrix, alpha = 5); greedy matching of topics on the correlation of word distributions. A first VEM version (estimated alpha) gave topics dominated by the most frequent terms, of little use as a control; Gibbs is retained.
- **Half sample**: STM refitted on 50% of the reviews drawn at random, topics matched in the same way.
- A topic is marked stable if both correlations exceed 0.5. Two topics are unstable: T3 "Long-haul comfort and entertainment" (LDA correlation 0.21) and T6 "Ground staff, desk and documents" (half sample 0.12). Their results should be read with caution.

## 6. Satisfaction drivers
- **(a) Rating ~ topics**: OLS of the overall rating (1 to 10) on the topic proportions, with group and period as controls, 13,045 competitor reviews. The proportions sum to 1: one reference topic is dropped for estimation, then the coefficients are re-expressed in **deviation coding** (gap to the mean of the K effects; the result does not depend on the dropped topic). Reading: +10 points of share for topic k, taken uniformly from the other topics, are associated with "coef" rating points. HC3 robust standard errors (computed by hand, the sandwich package not being installed). importance = |coef| / max|coef|. Sensitivities: post-Covid only, low-cost only, network only, with Wizz Air, theta with a rating-based prior (`topic_drivers_sensitivity.csv`); test of low-cost versus network differences (`topic_drivers_low_cost_vs_network.csv`). Alternative reading: effect of the rating on STM prevalence (`stm_prevalence_by_rating.csv`).
- **(b) Rating ~ sub-ratings**: 4 well-populated sub-ratings (seat_comfort, cabin_staff_service, ground_service, value_for_money; complete cases, n = 9,083); OLS coefficients with HC3 SEs, **LMG** relative importance (relaimpo, share of R²) and permutation importance from a **random forest** (300 trees, %IncMSE). Variant with food_and_beverages (n = 6,439). File `subrating_drivers.csv`.
- **(c) Uncovered topics**: for each topic, (i) correlation of its proportion with each sub-rating, (ii) coefficient of the topic when the 4 sub-ratings are added to the regression (same sample), (iii) sub-rating that would "naturally" cover it (a priori choice, based on content). A topic is declared uncovered if no sub-rating covers it by construction, if it remains significant (p < 0.01) after controlling for the sub-ratings and if its maximum correlation with a sub-rating stays below 0.4. Files `topic_coverage.csv` and `r2_text_vs_subratings.csv`.

## 7. Wizz Air importance-performance
- importance: that of `topic_drivers.csv` (competitors).
- wizz_share, competitor_share: mean post-Covid shares (244 Wizz Air reviews, 1,605 competitor reviews); gap = difference; Welch test in `importance_performance_detail.csv` (gap_p_value).
- wizz_mean_rating_when_topic: mean rating of the post-Covid Wizz Air reviews in which the topic is dominant (highest proportion). Small n (column n_wizz_dominant: 0 to 100 reviews); NA if no review.
- rating_contribution (detail file) = gap × 10 × coef: rating gap "expected" from the topic mix alone, to be read as an order of magnitude, not as a causal decomposition.

## 8. Cause mentions (controllable or sector-wide)
Phrase search in the raw post-Covid text (strike and air traffic control, weather, security queues and airport congestion, technical problem, cancellation, refund or compensation, fees, unreachable customer service): `cause_mentions_post_covid.csv`. Coarse indicator (no handling of negation or context); used to rank, not to measure precisely.

## 9. Limits
- Associations, not causes: reviews are self-selected (overrepresentation of extreme experiences: 79% of post-Covid Wizz Air reviews have a rating of 1).
- The model is learned on competitors: a theme specific to Wizz Air that does not exist for them would be absorbed into the existing themes.
- Small post-Covid n for some airlines (Jet2 22, Norwegian 23 reviews) and for the mean ratings by dominant topic at Wizz Air.
- English stems: the rare reviews in other languages are poorly represented.
- Two unstable topics (T3, T6).
