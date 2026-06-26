"""stock_model - a small, transparent statistical model for stock trading.

The package provides three composable pieces:

* :mod:`stock_model.indicators` - vectorised technical / statistical indicators.
* :mod:`stock_model.strategy`   - rule based signal generators that turn
  indicators into long / flat / short *positions*.
* :mod:`stock_model.backtest`   - an event-free, vectorised backtester that
  scores a strategy and reports the usual risk/return statistics.

Nothing here is investment advice.  It is an educational, reproducible
framework for *researching* trading rules on historical data.  See the package
README for the maths and the important caveats.
"""

from .indicators import (
    sma,
    ema,
    rolling_zscore,
    bollinger_bands,
    rsi,
    macd,
    rolling_volatility,
    atr,
)
from .strategy import (
    Strategy,
    MeanReversionStrategy,
    TrendFollowingStrategy,
    RSIStrategy,
    MACDStrategy,
    CompositeStrategy,
)
from .backtest import Backtester, BacktestResult
from .data import generate_synthetic_prices, load_csv, fetch_prices

__all__ = [
    # indicators
    "sma",
    "ema",
    "rolling_zscore",
    "bollinger_bands",
    "rsi",
    "macd",
    "rolling_volatility",
    "atr",
    # strategies
    "Strategy",
    "MeanReversionStrategy",
    "TrendFollowingStrategy",
    "RSIStrategy",
    "MACDStrategy",
    "CompositeStrategy",
    # backtest
    "Backtester",
    "BacktestResult",
    # data
    "generate_synthetic_prices",
    "load_csv",
    "fetch_prices",
]

__version__ = "0.1.0"
