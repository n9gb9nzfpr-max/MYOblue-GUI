"""Unit tests for the stock_model package.

Run with:  python -m pytest stock_model/tests   (or)   python stock_model/tests/test_stock_model.py
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from stock_model import (
    generate_synthetic_prices,
    sma,
    ema,
    rolling_zscore,
    rsi,
    macd,
    bollinger_bands,
    MeanReversionStrategy,
    TrendFollowingStrategy,
    RSIStrategy,
    MACDStrategy,
    CompositeStrategy,
    Backtester,
)


# --------------------------------------------------------------------------- #
# data
# --------------------------------------------------------------------------- #
def test_synthetic_is_reproducible():
    a = generate_synthetic_prices(n=200, seed=7)
    b = generate_synthetic_prices(n=200, seed=7)
    pd.testing.assert_frame_equal(a, b)
    assert list(a.columns) == ["open", "high", "low", "close", "adj_close", "volume"]
    # OHLC sanity: high is the max, low is the min on every bar.
    assert (a["high"] >= a[["open", "close"]].max(axis=1) - 1e-9).all()
    assert (a["low"] <= a[["open", "close"]].min(axis=1) + 1e-9).all()


# --------------------------------------------------------------------------- #
# indicators
# --------------------------------------------------------------------------- #
def test_sma_matches_manual():
    s = pd.Series([1.0, 2, 3, 4, 5])
    out = sma(s, 3)
    assert np.isnan(out.iloc[1])
    assert out.iloc[2] == 2.0
    assert out.iloc[4] == 4.0


def test_rsi_bounds():
    s = generate_synthetic_prices(n=300, seed=1)["close"]
    r = rsi(s, 14).dropna()
    assert (r >= 0).all() and (r <= 100).all()


def test_rsi_all_gains_is_100():
    s = pd.Series(np.arange(1, 50, dtype="float64"))  # strictly increasing
    r = rsi(s, 14).dropna()
    assert np.allclose(r, 100.0)


def test_zscore_centered():
    s = generate_synthetic_prices(n=500, seed=2)["close"]
    z = rolling_zscore(s, 20).dropna()
    # The rolling z-score should be roughly mean-zero over a long window.
    assert abs(z.mean()) < 0.5


def test_bollinger_ordering():
    s = generate_synthetic_prices(n=200, seed=3)["close"]
    b = bollinger_bands(s, 20, 2.0).dropna()
    assert (b["upper"] >= b["mid"]).all()
    assert (b["mid"] >= b["lower"]).all()


def test_macd_columns():
    s = generate_synthetic_prices(n=200, seed=4)["close"]
    m = macd(s)
    assert set(m.columns) == {"macd", "signal", "hist"}


# --------------------------------------------------------------------------- #
# strategies
# --------------------------------------------------------------------------- #
def _all_strategies():
    return [
        MeanReversionStrategy(),
        TrendFollowingStrategy(),
        RSIStrategy(),
        MACDStrategy(),
        CompositeStrategy(),
    ]


def test_signals_are_valid_positions():
    df = generate_synthetic_prices(n=400, seed=5)
    for strat in _all_strategies():
        pos = strat.generate_signals(df)
        assert pos.index.equals(df.index)
        assert set(pos.unique()).issubset({-1.0, 0.0, 1.0})
        assert not pos.isna().any()


def test_long_only_has_no_shorts():
    df = generate_synthetic_prices(n=400, seed=6)
    pos = MeanReversionStrategy(allow_short=False).generate_signals(df)
    assert (pos >= 0).all()


def test_short_enabled_can_go_short():
    df = generate_synthetic_prices(n=600, seed=8, regimes=True)
    pos = TrendFollowingStrategy(allow_short=True).generate_signals(df)
    assert (pos == -1.0).any()


# --------------------------------------------------------------------------- #
# backtester
# --------------------------------------------------------------------------- #
def test_no_lookahead_buy_and_hold_matches_benchmark():
    df = generate_synthetic_prices(n=300, seed=9)
    price = df["adj_close"]
    # Always-long position with zero cost must equal buy & hold benchmark.
    always_long = pd.Series(1.0, index=price.index)
    res = Backtester(cost_per_trade=0.0).run(price, always_long)
    np.testing.assert_allclose(
        res.equity_curve.to_numpy(),
        res.benchmark_equity.to_numpy(),
        rtol=1e-9,
    )


def test_costs_reduce_returns():
    df = generate_synthetic_prices(n=400, seed=10)
    price = df["adj_close"]
    pos = CompositeStrategy().generate_signals(df)
    cheap = Backtester(cost_per_trade=0.0).run(price, pos)
    pricey = Backtester(cost_per_trade=0.01).run(price, pos)
    assert pricey.stats["total_return"] <= cheap.stats["total_return"]


def test_stats_keys_present():
    df = generate_synthetic_prices(n=400, seed=11)
    res = Backtester().run(df["adj_close"], CompositeStrategy().generate_signals(df))
    for key in ("total_return", "cagr", "sharpe", "max_drawdown", "num_trades"):
        assert key in res.stats


def test_flat_position_is_riskless():
    df = generate_synthetic_prices(n=200, seed=12)
    price = df["adj_close"]
    flat = pd.Series(0.0, index=price.index)
    res = Backtester().run(price, flat)
    assert abs(res.stats["total_return"]) < 1e-12


if __name__ == "__main__":
    import sys
    import traceback

    funcs = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    failures = 0
    for fn in funcs:
        try:
            fn()
            print(f"PASS  {fn.__name__}")
        except Exception:  # noqa: BLE001
            failures += 1
            print(f"FAIL  {fn.__name__}")
            traceback.print_exc()
    print(f"\n{len(funcs) - failures}/{len(funcs)} passed")
    sys.exit(1 if failures else 0)
