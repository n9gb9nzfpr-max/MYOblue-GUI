"""Price data sources.

Three ways to get an OHLC DataFrame indexed by date:

* :func:`generate_synthetic_prices` - reproducible geometric-Brownian-motion
  data with optional trend/regime changes.  Always available, no network, ideal
  for tests and demos.
* :func:`load_csv` - read a CSV you already have.
* :func:`fetch_prices` - optionally download real data via ``yfinance`` if it is
  installed and the network is reachable; otherwise it raises a clear error.

All loaders return a DataFrame with lower-case columns
``open, high, low, close, volume`` (and ``adj_close`` when available), sorted by
a :class:`~pandas.DatetimeIndex`.
"""

from __future__ import annotations

from typing import Optional

import numpy as np
import pandas as pd


_OHLC_COLUMNS = ["open", "high", "low", "close", "volume"]


def generate_synthetic_prices(
    n: int = 1000,
    start: str = "2018-01-01",
    s0: float = 100.0,
    mu: float = 0.07,
    sigma: float = 0.20,
    seed: Optional[int] = 42,
    regimes: bool = True,
    periods_per_year: int = 252,
) -> pd.DataFrame:
    """Generate a reproducible synthetic OHLC series via geometric Brownian
    motion.

    ``mu`` and ``sigma`` are the *annual* drift and volatility.  When
    ``regimes`` is true the drift slowly flips sign a few times so that both
    trend-following and mean-reversion rules have something to chew on.
    """
    rng = np.random.default_rng(seed)
    dt = 1.0 / periods_per_year

    drift = np.full(n, mu, dtype="float64")
    if regimes:
        # A handful of alternating bull/bear/flat stretches.
        boundaries = np.sort(rng.choice(np.arange(1, n), size=3, replace=False))
        signs = [1.0, -0.8, 0.4, 1.2]
        prev = 0
        for i, b in enumerate(list(boundaries) + [n]):
            drift[prev:b] = mu * signs[i % len(signs)]
            prev = b

    shocks = rng.normal(0.0, 1.0, size=n)
    log_ret = (drift - 0.5 * sigma**2) * dt + sigma * np.sqrt(dt) * shocks
    close = s0 * np.exp(np.cumsum(log_ret))

    # Build a plausible OHLC envelope around the close.
    intraday = np.abs(rng.normal(0.0, sigma * np.sqrt(dt), size=n)) * close
    open_ = np.concatenate([[s0], close[:-1]])
    high = np.maximum(open_, close) + intraday
    low = np.minimum(open_, close) - intraday
    volume = rng.integers(1_000_000, 5_000_000, size=n).astype("float64")

    index = pd.bdate_range(start=start, periods=n)
    df = pd.DataFrame(
        {
            "open": open_,
            "high": high,
            "low": low,
            "close": close,
            "adj_close": close,
            "volume": volume,
        },
        index=index,
    )
    df.index.name = "date"
    return df


def _normalise(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    rename = {"adj close": "adj_close", "adjclose": "adj_close"}
    df = df.rename(columns=rename)
    if "close" not in df.columns and "adj_close" in df.columns:
        df["close"] = df["adj_close"]
    if not isinstance(df.index, pd.DatetimeIndex):
        for cand in ("date", "datetime", "timestamp"):
            if cand in df.columns:
                df[cand] = pd.to_datetime(df[cand])
                df = df.set_index(cand)
                break
    df = df.sort_index()
    return df


def load_csv(path: str, date_column: Optional[str] = None) -> pd.DataFrame:
    """Load OHLC data from a CSV file."""
    if date_column is not None:
        df = pd.read_csv(path, parse_dates=[date_column], index_col=date_column)
    else:
        df = pd.read_csv(path)
    return _normalise(df)


def fetch_prices(
    ticker: str,
    start: Optional[str] = None,
    end: Optional[str] = None,
    period: str = "5y",
    interval: str = "1d",
) -> pd.DataFrame:
    """Download real prices with ``yfinance`` if available.

    Raises a helpful :class:`RuntimeError` if the dependency is missing or the
    download returns nothing (e.g. no network), so callers can fall back to
    synthetic data.
    """
    try:
        import yfinance as yf  # type: ignore
    except ImportError as exc:  # pragma: no cover - environment dependent
        raise RuntimeError(
            "fetch_prices needs the optional 'yfinance' package "
            "(pip install yfinance). Use generate_synthetic_prices() or a CSV "
            "if you have no network access."
        ) from exc

    kwargs = {"interval": interval, "auto_adjust": False, "progress": False}
    if start:
        kwargs["start"] = start
        if end:
            kwargs["end"] = end
    else:
        kwargs["period"] = period

    raw = yf.download(ticker, **kwargs)
    if raw is None or raw.empty:  # pragma: no cover - network dependent
        raise RuntimeError(
            f"No data returned for {ticker!r}. Check the symbol/date range or "
            "network connectivity."
        )
    if isinstance(raw.columns, pd.MultiIndex):
        raw.columns = raw.columns.get_level_values(0)
    return _normalise(raw)
