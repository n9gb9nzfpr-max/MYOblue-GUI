# stock_model — a transparent statistical trading model

A small, self-contained Python package that turns price history into
**buy / sell / hold** signals using well-understood statistical rules, and then
**backtests** those rules so you can see how they would have performed.

> ⚠️ **Not investment advice.** This is an educational, reproducible research
> tool. Markets are noisy and largely unpredictable; a backtest that looks good
> on past data routinely fails out-of-sample. Do not trade real money on this.

This package lives alongside (and is completely independent of) the EMG/ECG
`MYOblue_GUI.py` application — it adds nothing to and changes nothing in that
program.

## What "statistical model" means here

Instead of trying to *predict* a price, each strategy makes a falsifiable
statistical statement about the price's recent behaviour and acts on it:

| Strategy          | Statistical idea | Buy when… | Sell when… |
|-------------------|------------------|-----------|------------|
| `mean_reversion`  | Price is a noisy series around a rolling mean; extreme deviations revert. Uses the **rolling z-score** `z = (P − μ_window) / σ_window`. | `z ≤ −entry_z` (unusually cheap) | `z ≥ +entry_z` (unusually rich) |
| `trend`           | Momentum / regime persistence via a **fast vs slow moving-average crossover**. | fast SMA > slow SMA | fast SMA < slow SMA |
| `rsi`             | Wilder's **RSI** momentum oscillator. | RSI ≤ 30 (oversold) | RSI ≥ 70 (overbought) |
| `macd`            | Sign of the **MACD histogram** (fast EMA − slow EMA vs its signal line). | histogram > 0 | histogram < 0 |
| `composite`       | **Ensemble vote** averaging mean-reversion + trend + RSI, thresholded. Diversifies across market regimes. | average score ≥ +threshold | average score ≤ −threshold |

All indicators are **causal** (value at time *t* uses only data up to *t*), and
the backtester **shifts positions by one bar** before applying returns, so a
signal generated at today's close is only traded from the next bar — no
look-ahead bias.

## Install

```bash
pip install -r stock_model/requirements.txt   # numpy + pandas
# optional, for live data downloads:
pip install yfinance
```

## Command-line usage

Run from the repository root.

```bash
# Default: composite strategy on reproducible synthetic data
python -m stock_model

# A specific strategy, allowing short positions
python -m stock_model --strategy mean_reversion --allow-short

# Real data (needs yfinance + network); falls back to synthetic if unavailable
python -m stock_model --ticker AAPL --strategy trend --period 5y

# Your own CSV (columns: Date, Open, High, Low, Close[, Adj Close, Volume])
python -m stock_model --csv my_prices.csv --strategy composite

# Save the equity curve for plotting elsewhere
python -m stock_model --save-equity equity.csv
```

Sample output:

```
Data source : synthetic data  (1000 bars, 2018-01-01 -> 2021-10-29)
Strategy    : composite[mean_reversion, trend_following, rsi]

Backtest summary
----------------------------------------
total_return              -14.76 %
cagr                       -3.95 %
annual_volatility          10.53 %
sharpe                      -0.330
max_drawdown              -22.14 %
win_rate                    0.496
num_trades                     36
benchmark_total_return    -38.29 %
excess_return              23.53 %

========================================
Latest signal (2021-10-29): HOLD / FLAT
Last price: 62.46
========================================
```

The **Latest signal** line is the actionable part: the position the strategy
would hold on the next bar — `BUY / LONG`, `SELL / SHORT`, or `HOLD / FLAT`.

## Library usage

```python
from stock_model import (
    generate_synthetic_prices, fetch_prices,
    CompositeStrategy, Backtester,
)

df = generate_synthetic_prices(n=1000, seed=42)   # or fetch_prices("MSFT")
positions = CompositeStrategy(allow_short=False).generate_signals(df)
result = Backtester(cost_per_trade=0.0005).run(df["adj_close"], positions)

print(result.summary())
print("today:", positions.iloc[-1])   # +1 long, 0 flat, -1 short
```

## Reported statistics

`total_return`, `cagr`, `annual_volatility`, `sharpe`, `sortino`,
`max_drawdown`, `calmar`, `win_rate`, `exposure`, `num_trades`, plus the
buy-and-hold `benchmark_total_return` and the strategy's `excess_return` over
it. All trading is charged a configurable proportional `cost_per_trade`
(commission + slippage).

## Tests

```bash
PYTHONPATH=. python stock_model/tests/test_stock_model.py   # built-in runner
# or, if pytest is installed:
PYTHONPATH=. python -m pytest stock_model/tests -q
```

The suite checks indicator correctness, signal validity, reproducibility, and —
importantly — that the backtester is free of look-ahead bias (an always-long
position with zero cost exactly reproduces buy-and-hold).

## Honest limitations

* Backtests are optimistic: real fills, slippage, gaps, and borrow costs for
  shorts are only crudely approximated.
* These are simple, widely-known rules with **no predictive edge guaranteed**.
  Good in-sample numbers are easy to manufacture and rarely survive live.
* Parameters here are defaults, not tuned. Any tuning you do should be
  validated out-of-sample (walk-forward) to avoid overfitting.
