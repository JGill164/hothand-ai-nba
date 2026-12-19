# How HotHand calculates its numbers

## Release check · December 17, 2026

The bundled 2026–27 snapshot contains 398 confirmed regular-season games, 30 teams and 530 current roster entries. The roster directory and the set of players who have appeared this season differ. An athlete can be on a roster without playing, or have played before being waived.

Run `npm run backtest` to rebuild these results from `data/history.json.gz`. The command works offline. New games or provider corrections may change the values after sync.

| Prediction | Sample | Result | Comparison |
| --- | ---: | ---: | ---: |
| Pregame winner | 320 games | 197 correct, 61.6% | Always choose home, 164 correct, 51.3% |
| Home win probability | 320 games | 0.2319 Brier score | Predict 50% every time, 0.2500 |
| Next appearance points | 5,144 player games | 4.651 MAE | Recent-form blend, 4.656 MAE |
| Next appearance rebounds | 5,144 player games | 1.906 MAE | |
| Next appearance assists | 5,144 player games | 1.366 MAE | |

The points difference is only 0.005 at the displayed precision. This gives little reason to prefer the more complicated formula. All candidate models were reviewed on this sample. Treat these as exploratory estimates and evaluate future games with the settings frozen before claiming a durable advantage.

## Evaluation design

Sort games by NBA date and stable game ID. At each date, forecast eligible outcomes and score every result using only previous dates. Then add the day's box scores and update Elo. A current player's roster assignment never supplies a feature to historical evaluation. Traded players keep a single identity across teams. A year change resets the ledger and ratings.

The first five games of each team and first eight appearances of each player provide history. A game is eligible for team evaluation only when both teams have five prior finals. A player is eligible if they have at least eight prior appearances and play in the target game. DNPs and empty placeholder rows do not count as zero-point appearances. The test includes athletes who subsequently left a roster.

## Team model

All teams start at 1500. The home advantage is 60 Elo points, or zero at a neutral site. These and the update rate of 20 are fixed assumptions.

```text
difference = home Elo + venue bonus − away Elo
p(home wins) = 1 / (1 + 10^(−difference / 400))
change = 20 × (home result − p)
new home Elo = old home Elo + change
new away Elo = old away Elo − change
```

A win has result 1 and a loss has result 0. Accuracy breaks an exact 50% tie toward the listed home team. The Brier score is the average squared difference between predicted home win probability and outcome. Lower is better. This comparison alone cannot establish calibration.

## Player model

Forecast points, rebounds and assists with each player's expanding mean over games played. The alternative tested for points used 70% of that mean plus 30% of the last five. The recent games also occur in the full-season mean, giving them extra weight in the alternative. Errors use unrounded predictions.

- MAE is the average absolute error in the unit of the statistic. Points RMSE was 6.055. RMSE gives more weight to unusually large errors.
- Recent PRA is the last five games' average of points plus rebounds plus assists. It ranks recent production. It does not test shot-to-shot dependence.
- The separate biggest-risers and biggest-drops lists compare five appearances with the five before them. Ten appearances are required. The form tracker uses a longer baseline.
- True shooting percentage is 100 × total points / [2 × (field goal attempts + 0.44 × free throw attempts)]. A zero denominator produces a missing value.
- Rolling windows show the available appearance count. Scoring variability is sample standard deviation. Two-point, three-point and free-throw splits use observed makes and attempts.
- Age analysis compares players within one year of age using peers with at least eight appearances. It excludes the player from their own comparison and requires five peers. This cross-section cannot identify an individual's aging trajectory.

## HotHand Index

For each appearance, PRA equals points plus rebounds plus assists. Use the latest 20 regular-season appearances in date order. For each of the newest five, compare the PRA total with each of the preceding 15. Count one for a larger value and half for a tie. Divide by 75 and round to a 0–100 scale. This is a rank-based effect size. The comparisons reuse games, so there are only 20 observations. The value does not express confidence, a league percentile or the probability of winning.

For example, 57 wins and six ties produce an index of 80. A player who has identical production every game scores 50. Stars can have ordinary weeks and role players can have exceptional ones. The 5G PRA column retains the absolute production measure.

The overview includes current players with 20 appearances, at least 15 minutes per game over the latest five, and at least one appearance in the seven calendar days ending on the latest final. For an index tie, higher recent average PRA comes first. The spotlight cycles through up to eight of the highest recent PRA players with an index of at least 70. When that group is empty it uses raw last-five production. Player profiles and the full directory also cover inactive players.

### Form filters

The following descriptive rules compare the latest five appearances with the 15 before them. The windows do not overlap. Deltas use the displayed window averages, rounded to one decimal. These thresholds are product choices. They have no established predictive value.

| Filter | Rule |
| --- | --- |
| Breakout | Index at least 70 and scoring up at least 4 points per game |
| Cooling off | Index at most 30 and scoring down at least 3 points per game |
| Shooting spike | True shooting up at least 10 percentage points, 8+ field goal attempts per game now and 5+ before, with attempts up less than 2 per game |
| More minutes | Minutes per appearance up at least 5 |

A shooting spike is a prompt to investigate possible regression. A role change may persist. True shooting can legitimately exceed 100%. A zero denominator leaves efficiency missing. The consistency column is the share of appearances within five points of the unrounded season scoring mean, inclusive, after 10 games. Lower-volume scorers can have higher values simply because of the fixed five-point tolerance.

## Forecast checks

**Regression benchmark.** The challenger uses three changes in per-game points, minutes and field goal attempts. Each change compares the last five appearances with the full prior season-to-date mean. The target is actual points minus the prior season-to-date mean. Fit a pooled ridge regression without an intercept. Use raw feature units and a fixed penalty of 100 on the sum-of-squares scale. Both the regression weights and the point-error threshold are frozen before each game date. Until at least 200 earlier eligible player games exist, the regression falls back to the season mean.

The benchmark had a points MAE of 4.6513. The season mean had 4.6506 before rounding to three decimals. The difference is negligible. The simpler forecast stays in use.

**Scoring range.** After the same warm-up, take the observation at rank ceil(0.80 × n) in the ascending list of absolute point errors from previous dates. Subtract and add that value to the next-appearance mean. Floor the lower end at zero. The app displays approximate endpoints rounded to one decimal. The evaluation uses full precision. The 80% target covered 81.37% of 4,905 eligible player games in this snapshot. This is a pooled empirical prediction range. Players with more variable roles can have lower coverage.

**Saved picks.** Same-day pregame forecasts are frozen at the first eligible refresh seen by a browser. The scoreboard must be fresh, both teams need five prior games, and the scheduled start must still be in the future. Picks are scored against confirmed finals with the same game ID, date and participants. The season replay reconstructs all eligible matchups from earlier dates. Both the prediction tracker and backtest give a 50–50 tie to the home side. A personal record is device-local and cannot establish a tamper-proof published track record.

## Research tools

- **Player DNA** uses six per-36-minute rates for current roster members with at least 10 appearances and 15 minutes per game. Standardize points, rebounds, assists, steals, blocks and three-point attempts with population standard deviations. A constant feature becomes zero. Rates use published per-game means and shooting totals. K-means initializes with the first sorted player ID, then the farthest remaining point from its nearest centre, up to six groups. Stop at stable assignments or 40 iterations. Show the nearest peers by Euclidean distance in the same group. The nearest league-wide players are shown when a group has a single member. This exploratory grouping can change after each refresh.
- **Teammate splits** use the player's current team and the games they actually played starting with the teammate's first appearance for that team this season. Both the shared and separate groups need three games. Pearson correlation uses shared scoring pairs only and requires eight pairs and nonzero variation in both series. Missing appearances mix injuries, coaching decisions and other causes. No claim is made about teammates being on the floor at the same time.
- **Opponent splits** aggregate all confirmed appearances against each opponent, including games before a trade. The comparison chart instead aligns two players by appearance number going backward from each player's latest game.
- **Scoring runs** sum consecutive credited points by a team using unique ESPN play IDs. Publish the chart only if both point totals match the box. The chart's horizontal axis is scoring plays, so long scoreless periods occupy no extra space. The shooting streak counts consecutive two- and three-point makes across each player's latest attempts, excluding free throws.

## Interpretation

These pregame and conditional player forecasts do not estimate availability, rotations, opponent-specific player effects, travel, rest or live win probability. Injuries are displayed where supplied. The model does not adjust a player's expected minutes. Repeated games share teams and players, so the observations are dependent. There is no independent future-season validation, verified betting edge or fixed confidence percentage. The app reports observed errors and sample sizes.
