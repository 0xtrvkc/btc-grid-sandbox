# BTC Grid Sandbox

[Open the dashboard](https://0xtrvkc.github.io/btc-grid-sandbox/)

A browser-only BTC spot-grid backtester in one `index.html`, with a macOS-style tinted-glass interface (light and dark, following the system setting). Download it and open it directly, or use GitHub Pages. No backend, framework, package installation or build step. Internet access is needed for price files and chart libraries.

## Quick start

1. Download `index.html` from this repository and open it in a browser. The standalone download named `sandbox.html` works the same way.
2. Wait for BTC data to load and the default backtest to complete.
3. Select **Configure strategy**. Choose a granularity, UTC date range, investment, price boundaries, grid count, spacing and fee.
4. Optionally enable the entry trigger, take-profit or stop-loss. These thresholds are **BTC prices in USD**, not portfolio return percentages. The fields stay empty until enabled; the suggested value is shown as a placeholder.
5. Press **Run backtest**. Input changes take effect on the next run. **Reset** restores the default configuration and runs it again.
6. Inspect **Overview**, **Profit lab**, **Risk & drawdown**, **Quant summary** and **Execution log**. Use the exports to save the run, fills, matched pairs or summary.

**Follow latest · rolling 1Y** is enabled by default. Whenever the page loads or **Fetch newest** is pressed, the date window ends at the newest candle in the source file and moves its start to one year earlier. Editing either date turns this off so a historical study cannot silently move. The coverage line reports excluded invalid rows, replaced duplicate timestamps, and warns when the upstream source is stale.

**Grid intervals and Net Profit / Grid are linked in both directions.** Editing the profit target solves for the nearest valid integer interval count. Editing the interval count recalculates the achievable average net profit after both fill fees. Range, fee, spacing and model changes preserve whichever of those two controls you edited last.

**Losing grids are blocked.** If any interval's net profit per completed cycle is ≤ 0 after both fees, the preview shows a red warning with the real (negative) value and the run is refused. If a target can't be reached within 2–170 intervals, the closest achievable value is shown instead of silently snapping to a limit.

**Stale data stays visible.** When the source's newest candle is older than expected, the status line and the run notes keep saying so after the run. Editing any input dims the results and shows an “Out of date” badge until you rerun.

### Cash-flow-first overview

The Overview leads with the account result (return after fees, buy & hold after fees, total P&L, maximum drawdown). The grid cash-flow block follows as collapsible supporting detail, and turns neutral when the account is underwater, so realized cycle income can't read as the headline result. A grid can harvest profitable buy→sell cycles while its remaining BTC inventory is underwater, so the dashboard presents both without allowing one to hide the other.

The cash-flow cockpit includes:

- net matched grid cash flow and realized Grid ROI;
- simple Grid APR and a clearly labelled hypothetical Grid APY scenario;
- observed cash flow per bot day and a normalized 30-day run rate;
- completed matched-pair velocity and average net profit per pair;
- gross matched spread, matched-pair fees, fee share and gross-profit retention;
- positive cash-flow months, best/worst cash-flow month and top-month concentration;
- annualized gross grid edge, working/in-range time and constant-pace capital payback;
- a direct reconciliation: grid cash flow + floating/other P&L = total account P&L.

APR and run rates normalize the observed historical period. APY assumes daily reinvestment that the fixed-order-size engine does not simulate. Capital payback holds the observed cash-flow pace constant and is not a forecast.

### Execution fidelity and exchange reconciliation

The simulator provides three explicit execution modes:

- **Close-only · conservative:** original close-to-close crossing logic. Intrabar reversals are invisible.
- **OHLC path · estimated:** accepts timestamped OHLC JSON and traverses O→L→H→C for an up bar or O→H→L→C for a down bar. This is an estimate because OHLC does not reveal the true tick sequence.
- **Close-only · calibrated sensitivity:** leaves every simulated fill and account statistic unchanged, while showing a separate grid-profit sensitivity using a user-entered fill multiplier.

Local JSON import accepts a flat `{timestamp: close}` object, timestamp keys whose values are OHLC objects, or an array of timestamped rows. Unix timestamps in seconds or milliseconds are supported. Files remain local to the browser. The bar interval is detected from the median timestamp spacing and matched to the nearest of 1m, 5m, 15m, 30m, 1h, 2h, 4h, 6h, 8h, 12h or 1D, so a 15-minute file is never treated as hourly. Imports appear as **Imported · 15M · file.json** in the granularity menu and never replace the remote datasets. Choosing **Imported file…** before importing opens the file picker and keeps the current data loaded.

**Stops.** Take-profit and stop-loss are checked at every observed path point: each close, or each O/H/L/C point in OHLC mode. **Stop fill price** defaults to the observed price that triggered the stop (conservative). **At threshold** fills at the stop price, unless the bar gapped through it, in which case it fills at the gap price. Run notes show the fill next to the threshold.

**Grid-profit convention.** *Strict* (default) counts only grid buy → grid sell pairs. *Exchange-style* also pairs the BTC bought at activation with its first grid sell at the activation price, which is closer to how many exchanges count completed sells. Total P&L is identical under both; use exchange-style when comparing with an exchange's grid profit.

Order sizing can remain capital-feasible or use an exact fractional **BTC per order**. Exact entry and final-exit price overrides reproduce known exchange executions without changing the selected timestamps. The final-exit override only replaces the end-of-test liquidation price, so it needs **Stop bot** and **Sell all BTC**; otherwise it is disabled. Retained BTC is always marked at the observed close. Optional exchange grid profit and matched-cycle inputs populate the execution-fidelity audit with fill capture, profit error and the most likely discrepancy driver. They never tune the backtest.

### Adaptive quant setup

The configuration now includes an optional **Adaptive** setup assistant. It combines the selected price file with daily MVRV and proposes a grid as of the selected backtest start. MVRV comes from the free [cointh.com API](https://cointh.com/api-docs) (`/api/v1/indicators/mvrv/history`, CORS-enabled, credited in the footer), falling back to `mvrv.json` from the companion analytics repository. The source in use is shown under the card. An MVRV value more than 3 days older than the test start is reported as stale and ignored, so only price signals set the regime.

- trailing 90-day log-return volatility sizes a 30-day expected-move range;
- 30-day and 90-day price momentum, plus directional efficiency, classify trend pressure and grid suitability;
- the latest MVRV value and its trailing 365-day Z-score classify accumulation or distribution conditions and skew the range;
- per-bar volatility proposes a fee-aware target net profit per grid, which is converted to the nearest valid integer interval count;
- the recommendation also proposes a cash buffer and geometric spacing.

Select **Adaptive**, inspect the five-signal readout, and choose **Apply recommendation**. Nothing is changed until that button is pressed, and every field remains editable afterward. Manual mode remains the default and the adaptive setup does not alter the simulation engine.

The cutoff is strict: price and MVRV observations must be timestamped at or before the first selected test observation. Later data cannot influence a historical recommendation. This is a point-in-time setup assistant, not a claim that the suggested parameters maximize future profit and not a dynamic live rebalancing bot.

### Default configuration

| Setting | Default |
| --- | --- |
| Execution model | Binance-style spot |
| Data | 1-hour closes; latest available 365 days |
| Investment | $1,000 |
| Range | First selected close ±20%, rounded for the input controls |
| Net profit / grid target | 0.50% after both fill fees |
| Grid count | Automatically solved to the nearest valid integer interval count |
| Spacing | Arithmetic |
| Trading fee | 0.1% on every fill, including seed and liquidation |
| Cash buffer | 1% |
| Setup assistant | Manual; Adaptive is optional |
| Entry trigger / TP / SL | Disabled |
| End of test | Keep open and mark remaining BTC to market |
| Annual risk-free rate | 3% for daily risk-adjusted metrics |

Changing the date range does not automatically recenter an existing grid. Use **Center on first close ±20%** when that is the intended setup. Data coverage comes from the selected file and can differ between granularities.

### Return robustness · PyBroker-inspired

**Quant summary** now reports 1,000 reproducible seven-day moving-block resamples of the total account’s daily returns, including fees and inventory effects:

- central 95% percentile ranges for annualized Sharpe and compounded sample-horizon return;
- median, p95 and p99 resampled daily-close maximum drawdowns;
- the descriptive share of positive resampled paths and count of defined Sharpe samples.

Inspired by [PyBroker’s bootstrap evaluation](https://www.pybroker.com/en/latest/notebooks/3.%20Evaluating%20with%20Bootstrap%20Metrics.html), implemented in JavaScript to preserve browser-only operation. PyBroker uses per-bar BCa intervals; this implementation uses moving blocks and percentile ranges. It does not install or execute PyBroker.

The fixed seed is `20261004`; each path contains the observed number of daily returns. Seven-day blocks never cross missing calendar days. Returns that cannot join a complete block are disclosed as excluded. Fewer than 30 daily returns or no complete seven-day block yields an explanatory unavailable state. Constant returns produce N/A Sharpe, while return and drawdown estimates remain available. Sharpe ranges require at least 90% defined samples and use the configured risk-free rate.

These are historical sample sensitivity estimates, not future probabilities or out-of-sample validation. Returns are resampled rather than prices, so orders are not re-executed. First/last daily intervals may be partial; missing-day changes and the initial entry interval are excluded, so the compounded sample return need not equal full-run ROI. Daily-close drawdowns can miss intraday losses. Both Run JSON and Summary TXT include the analysis; simulation fills and balances are unchanged.

## Research views

- **Overview:** cash-flow-first grid economics, followed by account/inventory reality; net ROI beside buy & hold, maximum drawdown, APR, CAGR, Sharpe, fees and balances; equity, price/fill and underwater charts.
- **Execution fidelity audit:** data resolution, simulated cycles, calibrated sensitivity, exchange fill capture, profit error and discrepancy attribution.
- **Profit lab:** grid and bot APR, hypothetical APY, two P&L attribution lenses, a waterfall, profit by interval, monthly return map and daily return distribution.
- **Halving-cycle return map (Profit lab):** choose 1, 2, 3, 4, 6 or 12 calendar months from the four confirmed halving dates used by the companion analytics dashboard. Each cell shows BTC's observed return over the part of that window covered by the *current grid run*. Select it to inspect the same slice's grid cash flow, full account return, floating/other change, completed pairs, fees and in-range observations. This highlights windows when matched grid cash flow is positive but the overall account loses value. A dot marks a partly observed window; cells outside the selected run are blank. The Run JSON includes the selected window size and window records.
- **Risk:** drawdown depth and duration, recovery needed, BTC exposure, Calmar, Sortino, volatility, Ulcer Index, historical daily VaR/expected shortfall and recovery episodes.
- **Quant summary:** a deterministic narrative from the actual run, rolling returns, BTC beta/correlation and a detailed scorecard. No external AI service.
- **Execution log:** paginated fills, matched-pair filtering, order ladder, fill and matched-pair CSVs, a run JSON and summary TXT.
- **Methodology:** formulas, assumptions and source references.

Dark and light themes, window-style chrome, keyboard controls and a navigation dropdown below 800px. The default view runs the latest available year of 1-hour data; it is an example configuration, not an optimized strategy.

Cycle-window returns run from the last bar before each UTC window to the last bar inside it (initial capital for the run's first window), so windows chain exactly to full-run ROI. A window that reaches the next halving is clipped there and marked partial, never dropped. All windows use the same cumulative grid simulation. They are not hypothetical fresh grid launches at every halving or a comparison with complete historical cycle returns when the selected backtest covers only part of a window. Confirmed halving origins are fixed at 2012-11-28, 2016-07-09, 2020-05-11 and 2024-04-20; a future estimated date never closes the live cycle.

## Grid conventions

The default **Binance-style spot** model follows the [Binance Spot Grid guide](https://www.binance.com/en/support/faq/detail/d5f441e8ab544a5b98241e00efb3a4ab):

- `N` intervals produce `N + 1` boundary prices. Arithmetic spacing is `(upper − lower) / N`; geometric spacing uses `(upper / lower)^(1 / N)`.
- Each interval independently alternates between a buy at its lower boundary and a sell at its upper boundary. Initial orders are arranged around the activation price, with a vacant boundary above it. Required sell inventory is purchased at activation.
- Fixed BTC quantity is sized to fund initial buys, seed inventory and USD fees, leaving the configurable cash buffer. Quantity does not compound during a run.
- Optional entry trigger, take-profit above the range, stop-loss below the range, and a choice to sell all BTC or retain inventory when stopped. The end-of-test action is explicit.
- Supports 2–170 static intervals. Dynamic exchange order limits, live execution, exchange lot rounding and BNB/BTC fee-token handling are outside this simulator.

The **Original simple · v1** option retains the [grid_trading_bot-inspired](https://github.com/jordantete/grid_trading_bot/blob/master/docs/concepts/grid-trading.md) model: `N` inclusive price levels, midpoint-based initial sides, a 50% BTC seed and fixed order quantity `initial_balance / N / activation_price`. The arithmetic range midpoint is displayed for both spacing modes.

## P&L and annualization

| Metric | Definition |
| --- | --- |
| Total P&L | Final fiat + final BTC × final close − starting capital; all fill fees included |
| ROI | Total P&L / starting capital |
| Matched grid profit | Completed adjacent grid buy/sell spreads less both fees; seed sales and stop liquidation excluded |
| Floating / other P&L | Total P&L minus matched grid profit; includes inventory and unmatched effects |
| Realized + unrealized | An alternative reconciliation using weighted average cost, including entry fees |
| Total APR | Full-window ROI × 365 / elapsed calendar days; APR, CAGR, APY and Calmar show N/A under 30 days |
| Bot APR | P&L at bot stop / starting capital × 365 / elapsed days since activation |
| Grid APR | Net matched profit / starting capital × 365 / bot duration |
| Grid APY scenario | `(1 + Grid APR / 365)^365 − 1`; hypothetical daily reinvestment, not simulated |
| Daily grid cash flow | Net matched grid profit / bot duration |
| Normalized 30-day cash flow | Daily grid cash flow × 30.4375 |
| Pair velocity | Completed matched pairs / bot duration |
| Gross-profit retention | Net matched grid profit / gross matched spread |
| Capital payback | Starting capital / positive observed daily grid cash flow; constant-pace scenario |
| CAGR | `(final equity / starting capital)^(365 / elapsed days) − 1` |
| APY scenario | `(1 + total APR / 365)^365 − 1`, using APR as a decimal; hypothetical daily reinvestment, not a simulated return |
| Daily Sharpe / Sortino | Adjacent UTC daily-close excess returns; sample standard deviation / downside RMS; annualization factor √365 |

Return formulas use decimals; the dashboard displays percentages. Annualization uses actual elapsed calendar time and a 365-day year. Zero-duration or undefined estimates display N/A.

The [Binance grid-profit and annualized-yield explanation](https://www.binance.com/en/support/faq/detail/688ff6ff08734848915de76a07b953dd) informs the distinction between cycle income and total account P&L. A profitable grid cycle does not establish a profitable portfolio. Retained BTC continues to affect full-window performance after a bot stop; bot APR ends at that stop.

Buy & hold is shown after fees (entry fee, plus an exit fee whenever the bot ends in cash) in the headline, the edge and the equity chart, with the gross price return underneath. Missing daily observations are excluded from daily return statistics. Full-run statistics remain unchanged when selecting a shorter visual window. Short or degenerate samples display N/A where appropriate.

### Risk and trade statistics

| Metric | Interpretation |
| --- | --- |
| Maximum drawdown | Largest percentage decline from a prior equity peak, including starting capital |
| Maximum runup | Largest percentage rise from a preceding equity trough |
| Drawdown duration | Time since the preceding peak; unrecovered episodes run through the selected end |
| Recovery needed | Percentage gain required for final equity to regain its high-water mark |
| Calmar | CAGR divided by maximum drawdown |
| Ulcer Index | Root mean square of percentage drawdown, weighted by elapsed time |
| Annualized volatility | Sample standard deviation of daily portfolio returns × √365 |
| Historical daily VaR / expected shortfall | Loss at the empirical 5th percentile / average loss in that tail; at least 20 daily returns required |
| Daily profit factor | Sum of positive daily equity P&L divided by absolute negative daily equity P&L |
| Matched-cycle win rate | Profitable completed grid pairs / all completed grid pairs; excludes unmatched inventory losses |
| BTC exposure | BTC market value / account equity; the average is weighted by elapsed time |
| BTC beta / correlation | Sensitivity to and co-movement with daily BTC returns; at least 20 paired daily returns required |

The scorecard also includes daily win rate, best and worst day, longest losing-day streak, matched holding time, turnover, recovery factor, tracking error, information ratio and annualized Jensen alpha. Legacy per-bar Sharpe and Sortino retain the original analyzer convention with its fixed 3% risk-free assumption, and show N/A when a denominator is undefined.

## Price source choice

BTC prices stay on the companion analytics dataset because the grid engine needs intraday bars: it provides 1H and 4H closes, and imports cover anything finer. The cointh.com API is daily-only, has no OHLC candles and doesn't name its price source, so it is used only for MVRV.

## Data and execution limits

Prices are fetched directly from [dynamic-btc-analytics-dashboard](https://github.com/0xtrvkc/dynamic-btc-analytics-dashboard): `btc_daily_price.json`, `btc_4h_price.json` or `btc_1h_price.json`. The flat `{date: close}` data are sorted and interpreted in UTC; each picker is bounded to the loaded file's actual coverage.

The files are tried on three hosts in order: the dataset's GitHub Pages site, `raw.githubusercontent.com`, then jsDelivr. Some ISPs and corporate networks block `raw.githubusercontent.com`, so it is no longer the only route. The coverage line names the host that served the data (for example `via GitHub Pages`), and JSON exports record it. jsDelivr can cache `@main` for up to about 12 hours, so it is the last resort.

The sandbox is future-data compatible, not a live exchange feed. New candles become available only after those source files are updated. **Fetch newest** bypasses the browser cache; with **Follow latest** enabled, the rolling one-year window advances to the newest loaded candle. The source files are rebuilt from a Bitstamp minute dump that is not refreshed daily, so after a file loads the sandbox fetches the closed candles that follow its last bar from public, CORS-enabled exchange APIs: Bitstamp BTC/USD first (the venue the files are built from; hourly, 4H and daily closes match the files exactly), then Coinbase BTC-USD, then Binance BTCUSDT. The file's last bar, which can be a partial period, is replaced by its final close, and the still-open candle is never used. The coverage line, run notes and JSON export (`repoLast`, `liveTail`) disclose the live source and bar count. If every exchange is unreachable, the file is used as-is and a stale-source warning, including why the top-up failed, prevents an old dataset from looking current. Duplicate timestamps use the last supplied observation and are disclosed in the coverage line.

Adaptive setup additionally requests `mvrv.json` from that repository. If it is unavailable, price-only backtests and manual configuration continue to work; the adaptive readout reports MVRV as unavailable rather than substituting a future or fabricated value.

Remote bundled datasets contain closes only. A fill is simulated when consecutive closes cross an active grid boundary, at that boundary's price; multiple crossed levels execute in price order. Imported OHLC data can use the documented deterministic path estimate, and imported minute data can substantially reduce missed reversals. Neither mode establishes the exact exchange tick path. Spread, slippage, exchange queue priority and tick-accurate execution are not modeled.

Exact entry/exit overrides affect seed or final-liquidation executions only. A calibrated multiplier is reporting-only: it does not create trades or change total P&L, ROI, drawdown or balances. Exchange comparison fields are similarly diagnostic and never influence the engine.

Uses [Chart.js 4.4.1 from cdnjs](https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js) and [annotation plugin 3.0.1 from jsDelivr](https://cdn.jsdelivr.net/npm/chartjs-plugin-annotation@3.0.1/dist/chartjs-plugin-annotation.min.js). Computation runs in an inline Blob worker, with a synchronous fallback where worker creation is unavailable. No account connection is needed.

## Validation

The v2 engine was checked against hand-calculated sizing, spacing, matched-pair P&L and annualization cases; cash/BTC/fee reconciliation; trigger, stop and retained-inventory cases; 100 seeded scenarios; both spacing modes on all three real datasets; and the full 128,858-bar hourly history available during validation. Independent NumPy calculations agreed for 13 risk metrics.

The delivered HTML fetched all three remote files in a JavaScript DOM/native-canvas test harness. All 13 Chart.js charts rendered; form validation, date bounds, annotations, navigation, exports and reset passed. Chart images were visually inspected. Full browser layout verification was unavailable in the execution environment.

Historical simulation. Not financial advice.

### Automated checks

Run `node --test tests/*.test.cjs` with Node.js 22 or newer; no packages are required. `tests/fixes.test.cjs` covers the v3 audit fixes: exit-override validity, losing-grid rejection and unreachable targets, exchange-style pairing, intrabar and threshold stops, gap fills, halving-clipped and chained cycle windows, interval detection, legacy ratio N/A, the after-fee hold benchmark, CoinTH MVRV parsing, stale-data run notes and the under-30-day annualization guard. GitHub Actions runs the same checks on pull requests and pushes to `main`. The suite covers independent bootstrap formula comparisons, fixed-seed reproducibility, gaps and degenerate samples, accounting reconciliation across model/spacing/exit combinations, worker parity, robustness-panel state changes and JSON/summary export integration.

For the bootstrap upgrade, 100 seeded full-output regression scenarios also matched the pre-upgrade engine after removing the new analytics field. A full browser visual check was unavailable because the browser binary could not be downloaded in the execution environment; the panel and export integration were exercised with a minimal DOM harness.
