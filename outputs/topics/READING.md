# Topics and satisfaction drivers: reading the results

All figures come from the files in `outputs/topics/` produced by `R/04_topics.R` (method: `METHOD.md`). Vocabulary: "share" = mean proportion of a topic in the reviews of a group; "coef" = change in the overall rating (1 to 10) associated with +10 points of topic share. These are associations observed in self-selected reviews, not causal effects.

Post-Covid context reminder (`key_numbers.csv`): 244 Wizz Air reviews, mean rating 1.92; 1,605 competitor reviews, mean rating 3.06 (low-cost 3.54); 9.0% satisfied reviews (rating >= 7) at Wizz Air against 19.4% at competitors; 193 of the 244 Wizz Air reviews (79%) have a rating of 1.

## The 10 topics (K = 10)
| T | Label | Stability (LDA / half sample) |
|---|---|---|
| 1 | Food and drinks on board | 0.85 / 0.91 |
| 2 | Smooth flight and friendly crew | 0.89 / 0.83 |
| 3 | Long-haul comfort and entertainment | **0.21** / 0.63 (unstable) |
| 4 | Seat allocation and pricing | 0.84 / 0.91 |
| 5 | Passenger assistance and care | 0.63 / 0.55 |
| 6 | Ground staff, desk and documents | 0.63 / **0.12** (unstable) |
| 7 | Delays, connections and waiting | 0.92 / 0.97 |
| 8 | Lost or damaged baggage | 0.71 / 0.91 |
| 9 | Baggage and boarding fees | 0.51 / 0.91 |
| 10 | Cancellations, refunds and customer service | 0.84 / 0.98 |

## Figure by figure
**fig01_searchK_diagnostics.png.** Held-out likelihood rises with no clear elbow from −6.563 (K = 6) to −6.484 (K = 16) and residuals fall from 2.80 to 2.45; both criteria always favour more topics. Semantic coherence falls from −75.2 to −93.6. Exclusivity is flat between K = 8 and 12 (9.56 to 9.60). K = 10 keeps a coherence (−84.3) close to K = 9 (−82.3) with a better held-out likelihood (−6.522 versus −6.533); K = 8 merges distinct themes (fees and seat prices), K = 12 mainly adds a small "Covid rules" theme (`alt_K_terms.csv`).

**fig02_top_terms.png.** The dominant terms are clear for the operational themes: delay and hour (T7), luggag, lost, baggag (T8), check, bag, pay, charg (T9), cancel, refund, customer_servic (T10). T3 mixes seat, food, economi, entertain: it is a less sharp "long-haul product" theme, which fits its low stability.

**fig03_topic_shares_airline_post.png.** The cancellations and refunds theme (T10) is the top subject for all airlines post-Covid; Wizz Air has the highest share (31%), ahead of Vueling (30%), Turkish (29%), LOT and Norwegian (26%). The positive theme T2 weighs only 5% at Wizz Air against 24% at Volotea, 17% at Jet2 and 16% at Norwegian. Lufthansa (13%) and Air France and British Airways (10%) talk the most about meals; Austrian (16%) and Air France (15%) the most about lost baggage. Jet2 (22 reviews) and Norwegian (23 reviews) have n too small to be read on their own.

**fig04_topic_shares_group_post.png.** Wizz Air (244 reviews) versus low-cost (533) and network (1,072): T10 31.1% versus 20.1% and 23.2%; T7 delays 16.2% versus 12.8% and 13.2%; T9 fees 12.5% versus 13.2% and 5.2%; T2 smooth flight 5.3% versus 12.5% and 7.3%. Network carriers stand out on meals (9.1% versus 3.2% for low-cost) and lost baggage (10.0% versus 5.5%).

**fig05_topic_shares_satisfaction_post.png.** Competitors post-Covid, 312 satisfied reviews and 1,226 dissatisfied ones. Satisfied: T2 32.7% (versus 2.8% among the dissatisfied), T5 14.6% (4.8%), T3 10.2% (3.6%). Dissatisfied: T10 27.1% (versus 5.9%), T6 14.8% (4.9%), T7 14.7% (7.3%), T8 10.3% (2.6%). T4 seats and pricing has the same share in both groups (7.5% and 7.6%): it is present everywhere and discriminates little.

**fig06_topic_drivers.png.** Regression on 13,045 competitor reviews, R² = 0.66. Associated with a higher rating: T2 +0.88 (95% CI about ±0.02), T5 +0.66, T3 +0.29. Associated with a lower rating: T6 −0.37, T7 −0.30, T10 −0.30, T8 −0.29, T4 −0.24, T9 −0.22, T1 −0.11. All have p < 1e-12. The coefficients are stable in post-Covid only (1,605 reviews, R² 0.67; for example T10 −0.28, T7 −0.30, T2 +1.01) and with Wizz Air included (`topic_drivers_sensitivity.csv`). With the "circular" theta (prior depending on the rating), R² rises to 0.77 for similar coefficients: the R² gap measures what the rating injects through the prior, hence the choice of theta with an average prior.

**fig07_importance_performance_wizz.png.** At the top left, the negative themes that are more frequent at Wizz Air: T10 (+9.0 points, p = 9e-7), T9 (+4.6 points, p = 4e-5), T7 (+3.1 points, p = 0.007); T4 (+0.7 point) is not significant (p = 0.30). At the bottom right, the most important positive theme, T2, is 3.7 points less present at Wizz Air (p = 1e-5). T6 (−0.7 point, p = 0.47) and T5 (−0.6 point, p = 0.29) do not differ.

**fig08_subrating_drivers_lmg.png.** Rating ~ 4 sub-ratings, R² 0.87 (low-cost, 4,199 reviews) and 0.85 (network, 4,884 reviews). Share of R² (LMG), low-cost then network: value for money 32% and 35%, ground service 28% and 26%, crew 21% and 20%, seat comfort 18% and 19%. The random forest gives the same order for all competitors together (value for money 31%, crew 26%, ground 26%, seat 17%).

## Short reading: the 3 largest gaps unfavourable to Wizz Air (post-Covid)
1. **Cancellations, refunds and customer service (T10)**: 31.1% of the Wizz Air text versus 22.1% at competitors (+9.0 points) and 20.1% at low-cost carriers (+11.1). It is the dominant topic of 100 of the 244 Wizz Air reviews, whose mean rating is 1.13. Its share at Wizz Air doubled compared with pre-Covid (14.6%). The phrases "refund / compensation / voucher" appear in 34.8% of Wizz Air reviews against 19.7% at low-cost carriers and 21.0% at network carriers (`cause_mentions_post_covid.csv`).
2. **Baggage and boarding fees (T9)**: 12.5% versus 7.8% (+4.6 points), but at the level of the other low-cost carriers (13.2%): it is a business-model gap more than one specific to Wizz Air. Its share at Wizz Air has fallen since pre-Covid (21.8%). 38 reviews dominated by this topic, mean rating 1.32.
3. **Delays, connections and waiting (T7)**: 16.2% versus 13.1% (+3.1 points) and 12.8% at low-cost carriers (+3.4). 44 dominated reviews, mean rating 1.32.
Conversely, the lack of positive content (T2, −3.7 points, and −7.2 points against low-cost carriers) is the gap that "costs" the most in the indicative gap × coef decomposition (−0.33 rating points, against −0.27 for T10, −0.10 for T9 and −0.09 for T7). In total, the topic mix "explains" about −0.73 points of the −1.13 point gap in mean rating between Wizz Air and competitors (order of magnitude, not a causal decomposition).

## Answers to the guiding questions
**Drivers controlled by Wizz Air versus sector-wide drivers.** The themes on which Wizz Air lags are mostly operational and specific to the airline: handling of cancellations and refunds (T10), ancillary fees (T9), delays (T7). Sector-wide causes are rarely cited in Wizz Air's post-Covid text: strike or air traffic control 1.2% of reviews (3 reviews), weather 1.2%, security queues or airport congestion 2.1%; against cancellation 26.2% (low-cost 12.8%, network 18.4%), refund or compensation 34.8%, fees 20.1%, technical problem 2.9%. The delays theme probably mixes airline-specific and sector-wide causes (the review rarely states the cause); the phrase search is coarse, but nothing suggests that Wizz Air complaints are primarily attributed to strikes or airports. The share of T7 at Wizz Air (16.2%) is in fact close to that of easyJet and Jet2 (16%), which suggests a component common to European low-cost carriers in 2021-2022.

**Are low-cost carriers judged on different criteria than network carriers?** On the sub-ratings, barely: the order and the LMG shares are almost identical (value for money 32% versus 35%, ground service 28% versus 26%). In the text, yes for some themes (`topic_drivers_low_cost_vs_network.csv`): seat allocation and pricing weigh less for low-cost carriers (−0.13 versus −0.37, p = 3e-14), ground staff and the desk weigh more (−0.45 versus −0.29, p = 4e-12), passenger assistance is valued more (+0.72 versus +0.50, p = 1e-6) and talking about meals is more negative (−0.23 versus −0.07, p = 6e-5). Cancellations and refunds (−0.28 versus −0.29, p = 0.75), lost baggage and fees do not differ: these are common criteria. The subjects discussed differ more than their weight: low-cost passengers talk about fees (13.2% versus 5.2%), network passengers about meals and lost baggage.

**Where text and sub-ratings agree or diverge.** Agreement: both readings put human service (crew, ground) and perceived value first, and the sub-ratings explain the rating better than the text (R² 0.86 versus 0.67 on the same 9,083 reviews, 0.88 together, `r2_text_vs_subratings.csv`). Divergence: each topic keeps 23% to 45% of its effect after controlling for the sub-ratings and remains significant (p < 1e-7, `topic_coverage.csv`). Five important themes match no sub-rating: cancellations and refunds (maximum correlation with a sub-rating 0.40, with value for money), delays (0.34), lost baggage (0.25), fees (0.20) and seat allocation and pricing (0.16). These themes represent 72% of the Wizz Air post-Covid text (31.1 + 16.2 + 12.5 + 8.3 + 4.1). Their effect passes in part into the "ground service" sub-rating, which acts as a receptacle for disruptions (correlation −0.33 with T7 and −0.34 with T10), even though a cancellation handled remotely is not a ground service. Another divergence: talking about meals is associated with a lower rating (−0.11) while the meals sub-rating is a positive driver (LMG 15% in the variant with meals): people write about meals mostly to complain. A "disruption and refund handling" sub-rating is therefore missing to track the market's first subject of complaint.

## Limits and uncertainties
- Associations only; reviews are self-selected and very bimodal.
- The model is learned on competitors and applied to Wizz Air: a theme specific to Wizz Air would be spread across the existing themes. The projection is not very sensitive to the prior (gaps modified by less than 1.5 points).
- T3 and T6 are unstable (correlation 0.21 with the LDA for T3, 0.12 on the half sample for T6): not to be used alone for a decision.
- Small n: Jet2 (22) and Norwegian (23) in post-Covid; mean ratings by dominant topic at Wizz Air rest on 0 to 100 reviews (T3 none, T8 2, T1 3).
- The phrase-based search for causes ignores negation and context; it ranks the causes, it does not measure them.
