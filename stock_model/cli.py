"""Command-line interface: research a strategy and print today's recommendation.

Examples
--------
Run the default composite strategy on reproducible synthetic data::

    python -m stock_model

Backtest a real ticker (needs `yfinance` + network) with the trend rule::

    python -m stock_model --ticker AAPL --strategy trend

Use your own CSV and allow short positions::

    python -m stock_model --csv prices.csv --strategy mean_reversion --allow-short
"""

from __future__ import annotations

import argparse
import sys

import pandas as pd

from . import data as data_mod
from .backtest import Backtester
from .strategy import (
    MeanReversionStrategy,
    TrendFollowingStrategy,
    RSIStrategy,
    MACDStrategy,
    CompositeStrategy,
)

_STRATEGIES = {
    "mean_reversion": MeanReversionStrategy,
    "trend": TrendFollowingStrategy,
    "rsi": RSIStrategy,
    "macd": MACDStrategy,
    "composite": CompositeStrategy,
}

_ACTION = {1.0: "BUY / LONG", 0.0: "HOLD / FLAT", -1.0: "SELL / SHORT"}


def _build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="stock_model",
        description="Statistical buy/sell signal model with a backtest.",
    )
    src = p.add_argument_group("data source (mutually exclusive)")
    src.add_argument("--ticker", help="download this symbol via yfinance")
    src.add_argument("--csv", help="load OHLC data from this CSV file")
    src.add_argument(
        "--synthetic",
        action="store_true",
        help="use reproducible synthetic data (the default if nothing else set)",
    )
    p.add_argument("--start", help="start date for --ticker (YYYY-MM-DD)")
    p.add_argument("--end", help="end date for --ticker (YYYY-MM-DD)")
    p.add_argument("--period", default="5y", help="yfinance period if no start date")

    p.add_argument(
        "--strategy",
        choices=sorted(_STRATEGIES),
        default="composite",
        help="signal generator to use (default: composite)",
    )
    p.add_argument("--allow-short", action="store_true", help="permit short positions")
    p.add_argument(
        "--cost",
        type=float,
        default=0.0005,
        help="per-trade cost as a fraction (default 0.0005 = 5 bps)",
    )
    p.add_argument(
        "--periods-per-year",
        type=int,
        default=252,
        help="annualisation factor (252 daily, 52 weekly, 12 monthly)",
    )
    p.add_argument("--save-equity", help="write the equity curve to this CSV path")
    return p


def _load_prices(args: argparse.Namespace) -> pd.DataFrame:
    if args.ticker:
        try:
            return data_mod.fetch_prices(
                args.ticker, start=args.start, end=args.end, period=args.period
            )
        except RuntimeError as exc:
            print(f"warning: {exc}\nFalling back to synthetic data.\n", file=sys.stderr)
            return data_mod.generate_synthetic_prices()
    if args.csv:
        return data_mod.load_csv(args.csv)
    return data_mod.generate_synthetic_prices()


def _make_strategy(args: argparse.Namespace):
    cls = _STRATEGIES[args.strategy]
    return cls(allow_short=args.allow_short)


def main(argv=None) -> int:
    args = _build_parser().parse_args(argv)
    prices_df = _load_prices(args)
    price = prices_df["adj_close"] if "adj_close" in prices_df.columns else prices_df["close"]

    strategy = _make_strategy(args)
    positions = strategy.generate_signals(prices_df)

    bt = Backtester(
        cost_per_trade=args.cost,
        periods_per_year=args.periods_per_year,
    )
    result = bt.run(price, positions, benchmark=True)

    source = (
        f"ticker {args.ticker}" if args.ticker
        else f"csv {args.csv}" if args.csv
        else "synthetic data"
    )
    print(f"Data source : {source}  ({len(price)} bars, "
          f"{price.index[0].date()} -> {price.index[-1].date()})")
    print(f"Strategy    : {strategy.describe()}"
          f"{' (short enabled)' if args.allow_short else ''}")
    print()
    print(result.summary())

    # Today's recommendation = the position the strategy would hold next bar.
    latest_pos = float(positions.iloc[-1])
    action = _ACTION.get(latest_pos, f"position {latest_pos:+.2f}")
    print()
    print("=" * 40)
    print(f"Latest signal ({price.index[-1].date()}): {action}")
    print(f"Last price: {price.iloc[-1]:.2f}")
    print("=" * 40)
    print("\nNote: research/education only. Not investment advice. Past "
          "performance does not predict future results.")

    if args.save_equity:
        out = pd.DataFrame(
            {
                "equity": result.equity_curve,
                "benchmark": result.benchmark_equity,
                "position": result.positions,
            }
        )
        out.to_csv(args.save_equity)
        print(f"\nEquity curve written to {args.save_equity}")

    return 0


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
