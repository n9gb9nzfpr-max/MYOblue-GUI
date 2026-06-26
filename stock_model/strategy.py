"""Signal-generating strategies.

A *strategy* maps a price DataFrame to a ``position`` series taking values in
``{-1, 0, +1}`` (short / flat / long).  The backtester is responsible for
turning positions into PnL, so strategies stay pure and easy to test.

Design rules every strategy obeys:

* **No look-ahead.**  The position to *hold* on day ``t`` is decided from
  information available at the close of day ``t``.  The backtester then applies
  it to the return realised between ``t`` and ``t+1`` (it shifts positions by
  one bar), so a signal is never traded on the same bar that produced it.
* **Determinism.**  Same data + same parameters => same signals.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence

import numpy as np
import pandas as pd

from . import indicators as ind


def _price(df: pd.DataFrame) -> pd.Series:
    """Return the column used as 'the price'.  Prefer adjusted close."""
    for col in ("adj_close", "close", "price"):
        if col in df.columns:
            return df[col].astype("float64")
    # Single-column frame or a Series-like: take the first numeric column.
    return df.iloc[:, 0].astype("float64")


class Strategy:
    """Base class.  Subclasses implement :meth:`generate_signals`."""

    name = "base"

    def generate_signals(self, df: pd.DataFrame) -> pd.Series:  # pragma: no cover
        raise NotImplementedError

    def describe(self) -> str:
        return self.name

    @staticmethod
    def _flatten_short(position: pd.Series, allow_short: bool) -> pd.Series:
        if not allow_short:
            position = position.clip(lower=0.0)
        return position.fillna(0.0)


@dataclass
class MeanReversionStrategy(Strategy):
    """Buy statistically cheap, sell statistically rich.

    Uses the rolling z-score of price.  When the z-score drops below
    ``-entry_z`` the asset is unusually cheap relative to its own recent history
    -> go long.  We exit (or flip short, if enabled) once it reverts past
    ``exit_z``.  This is a textbook mean-reversion rule and works best on
    range-bound, stationary-ish series.
    """

    window: int = 20
    entry_z: float = 1.0
    exit_z: float = 0.0
    allow_short: bool = False
    name: str = "mean_reversion"

    def generate_signals(self, df: pd.DataFrame) -> pd.Series:
        price = _price(df)
        z = ind.rolling_zscore(price, self.window)

        position = pd.Series(np.nan, index=price.index, dtype="float64")
        position[z <= -self.entry_z] = 1.0          # cheap -> long
        position[z >= self.entry_z] = -1.0          # rich  -> short candidate
        position[z.abs() <= self.exit_z] = 0.0      # reverted -> flat
        # Hold the last decision until a new threshold is crossed.
        position = position.ffill()
        return self._flatten_short(position, self.allow_short).rename(self.name)


@dataclass
class TrendFollowingStrategy(Strategy):
    """Classic fast/slow moving-average crossover (momentum).

    Long while the fast SMA is above the slow SMA, flat (or short) otherwise.
    Complements mean-reversion: it makes money in trends, where mean-reversion
    bleeds.
    """

    fast: int = 20
    slow: int = 50
    allow_short: bool = False
    name: str = "trend_following"

    def generate_signals(self, df: pd.DataFrame) -> pd.Series:
        price = _price(df)
        fast = ind.sma(price, self.fast)
        slow = ind.sma(price, self.slow)
        position = pd.Series(0.0, index=price.index, dtype="float64")
        position[fast > slow] = 1.0
        position[fast < slow] = -1.0
        position[fast.isna() | slow.isna()] = np.nan
        position = position.ffill()
        return self._flatten_short(position, self.allow_short).rename(self.name)


@dataclass
class RSIStrategy(Strategy):
    """Momentum-oscillator mean reversion using Wilder's RSI."""

    window: int = 14
    lower: float = 30.0
    upper: float = 70.0
    allow_short: bool = False
    name: str = "rsi"

    def generate_signals(self, df: pd.DataFrame) -> pd.Series:
        price = _price(df)
        r = ind.rsi(price, self.window)
        position = pd.Series(np.nan, index=price.index, dtype="float64")
        position[r <= self.lower] = 1.0     # oversold -> long
        position[r >= self.upper] = -1.0    # overbought -> short candidate
        # Exit back toward neutral when RSI crosses 50.
        position[(r > 45) & (r < 55)] = 0.0
        position = position.ffill()
        return self._flatten_short(position, self.allow_short).rename(self.name)


@dataclass
class MACDStrategy(Strategy):
    """Trend/momentum via the sign of the MACD histogram."""

    fast: int = 12
    slow: int = 26
    signal: int = 9
    allow_short: bool = False
    name: str = "macd"

    def generate_signals(self, df: pd.DataFrame) -> pd.Series:
        price = _price(df)
        m = ind.macd(price, self.fast, self.slow, self.signal)
        hist = m["hist"]
        position = pd.Series(0.0, index=price.index, dtype="float64")
        position[hist > 0] = 1.0
        position[hist < 0] = -1.0
        position[hist.isna()] = np.nan
        position = position.ffill()
        return self._flatten_short(position, self.allow_short).rename(self.name)


@dataclass
class CompositeStrategy(Strategy):
    """Ensemble: average the votes of several sub-strategies.

    Each sub-strategy returns a position in ``[-1, 1]``; we average them
    (optionally weighted) and threshold the result.  Diversifying across a
    mean-reversion rule and a trend rule reduces dependence on any single
    market regime.
    """

    strategies: Sequence[Strategy] = None
    weights: Sequence[float] = None
    threshold: float = 0.34
    allow_short: bool = False
    name: str = "composite"

    def __post_init__(self) -> None:
        if self.strategies is None:
            self.strategies = [
                MeanReversionStrategy(),
                TrendFollowingStrategy(),
                RSIStrategy(),
            ]
        if self.weights is None:
            self.weights = [1.0] * len(self.strategies)
        if len(self.weights) != len(self.strategies):
            raise ValueError("weights and strategies must have equal length")

    def generate_signals(self, df: pd.DataFrame) -> pd.Series:
        votes = []
        for strat in self.strategies:
            # Score in [-1, 1]; let each sub-strategy vote with its own sign.
            votes.append(strat.generate_signals(df))
        matrix = pd.concat(votes, axis=1)
        weights = np.asarray(self.weights, dtype="float64")
        score = (matrix.to_numpy() * weights).sum(axis=1) / weights.sum()
        score = pd.Series(score, index=matrix.index)

        position = pd.Series(0.0, index=score.index, dtype="float64")
        position[score >= self.threshold] = 1.0
        position[score <= -self.threshold] = -1.0
        return self._flatten_short(position, self.allow_short).rename(self.name)

    def describe(self) -> str:
        parts = ", ".join(s.name for s in self.strategies)
        return f"composite[{parts}]"
