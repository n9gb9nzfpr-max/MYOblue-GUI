"""Vectorised technical / statistical indicators.

Every function takes a :class:`pandas.Series` (or DataFrame for OHLC based
indicators) and returns a new Series/DataFrame aligned to the input index.
Indicators never look into the future: value at time ``t`` only uses data up to
and including ``t``.
"""

from __future__ import annotations

import numpy as np
import pandas as pd


def sma(series: pd.Series, window: int) -> pd.Series:
    """Simple moving average over ``window`` observations."""
    return series.rolling(window=window, min_periods=window).mean()


def ema(series: pd.Series, span: int) -> pd.Series:
    """Exponential moving average with the given span."""
    return series.ewm(span=span, adjust=False).mean()


def rolling_volatility(returns: pd.Series, window: int) -> pd.Series:
    """Rolling sample standard deviation of returns."""
    return returns.rolling(window=window, min_periods=window).std(ddof=1)


def rolling_zscore(series: pd.Series, window: int) -> pd.Series:
    """Rolling z-score: how many standard deviations ``series`` sits from its
    own rolling mean.

    This is the statistical heart of the mean-reversion strategy.  A large
    positive z-score means the price is unusually *high* relative to its recent
    behaviour (a possible sell), a large negative value means unusually *low*
    (a possible buy).
    """
    mean = series.rolling(window=window, min_periods=window).mean()
    std = series.rolling(window=window, min_periods=window).std(ddof=1)
    return (series - mean) / std


def bollinger_bands(
    series: pd.Series, window: int = 20, num_std: float = 2.0
) -> pd.DataFrame:
    """Bollinger bands: ``mid`` is the moving average, ``upper``/``lower`` are
    ``num_std`` rolling standard deviations away.  ``pct_b`` reports where the
    price sits inside the band (0 = lower band, 1 = upper band)."""
    mid = series.rolling(window=window, min_periods=window).mean()
    std = series.rolling(window=window, min_periods=window).std(ddof=1)
    upper = mid + num_std * std
    lower = mid - num_std * std
    width = (upper - lower)
    pct_b = (series - lower) / width.replace(0, np.nan)
    return pd.DataFrame(
        {"mid": mid, "upper": upper, "lower": lower, "pct_b": pct_b}
    )


def rsi(series: pd.Series, window: int = 14) -> pd.Series:
    """Wilder's Relative Strength Index, bounded in ``[0, 100]``.

    Values above ~70 are conventionally "overbought", below ~30 "oversold".
    """
    delta = series.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)
    # Wilder smoothing == EMA with alpha = 1/window.
    avg_gain = gain.ewm(alpha=1.0 / window, adjust=False, min_periods=window).mean()
    avg_loss = loss.ewm(alpha=1.0 / window, adjust=False, min_periods=window).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    out = 100.0 - (100.0 / (1.0 + rs))
    # If there were no losses at all the RSI is 100 by definition.
    out = out.where(avg_loss != 0, 100.0)
    return out


def macd(
    series: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9
) -> pd.DataFrame:
    """Moving Average Convergence Divergence.

    Returns the ``macd`` line (fast EMA - slow EMA), its ``signal`` EMA and the
    ``hist`` (macd - signal) histogram.
    """
    macd_line = ema(series, fast) - ema(series, slow)
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    hist = macd_line - signal_line
    return pd.DataFrame({"macd": macd_line, "signal": signal_line, "hist": hist})


def atr(df: pd.DataFrame, window: int = 14) -> pd.Series:
    """Average True Range from an OHLC frame (columns: high, low, close)."""
    high, low, close = df["high"], df["low"], df["close"]
    prev_close = close.shift(1)
    true_range = pd.concat(
        [
            (high - low),
            (high - prev_close).abs(),
            (low - prev_close).abs(),
        ],
        axis=1,
    ).max(axis=1)
    return true_range.ewm(alpha=1.0 / window, adjust=False, min_periods=window).mean()
