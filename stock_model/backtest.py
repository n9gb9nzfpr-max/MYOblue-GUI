"""A small, honest, vectorised backtester.

It deliberately keeps things simple and conservative:

* Positions are **shifted by one bar** before being multiplied by returns, so a
  signal generated from today's close is only traded from tomorrow's open
  onward.  This removes the most common form of look-ahead bias.
* Trading is charged a **proportional cost** (commission + slippage) on every
  change in position size.
* Returns are simple (arithmetic) daily returns; the equity curve compounds
  them.

The reported statistics are the standard ones, annualised with a configurable
number of ``periods_per_year`` (252 for daily US equities).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional

import numpy as np
import pandas as pd


@dataclass
class BacktestResult:
    equity_curve: pd.Series
    returns: pd.Series
    positions: pd.Series
    trades: pd.Series
    stats: dict = field(default_factory=dict)
    benchmark_equity: Optional[pd.Series] = None

    def summary(self) -> str:
        lines = ["Backtest summary", "-" * 40]
        for key, value in self.stats.items():
            if isinstance(value, float):
                if key.endswith("_pct") or "return" in key or "drawdown" in key or "cagr" in key or "volatility" in key:
                    lines.append(f"{key:<22} {value * 100:>9.2f} %")
                else:
                    lines.append(f"{key:<22} {value:>11.3f}")
            else:
                lines.append(f"{key:<22} {value:>11}")
        return "\n".join(lines)


class Backtester:
    def __init__(
        self,
        cost_per_trade: float = 0.0005,   # 5 bps per side (commission+slippage)
        periods_per_year: int = 252,
        risk_free_rate: float = 0.0,      # annual, used for Sharpe/Sortino
    ) -> None:
        self.cost_per_trade = float(cost_per_trade)
        self.periods_per_year = int(periods_per_year)
        self.risk_free_rate = float(risk_free_rate)

    def run(
        self,
        prices: pd.Series,
        positions: pd.Series,
        benchmark: bool = True,
    ) -> BacktestResult:
        prices = prices.astype("float64")
        asset_ret = prices.pct_change().fillna(0.0)

        # Trade tomorrow on today's signal -> shift the position.
        held = positions.reindex(prices.index).ffill().fillna(0.0)
        traded = held.shift(1).fillna(0.0)

        # Cost is charged on the change in exposure each bar.
        turnover = traded.diff().abs().fillna(traded.abs())
        cost = turnover * self.cost_per_trade

        strat_ret = traded * asset_ret - cost
        equity = (1.0 + strat_ret).cumprod()

        stats = self._stats(strat_ret, equity, traded)

        benchmark_equity = None
        if benchmark:
            benchmark_equity = (1.0 + asset_ret).cumprod()
            stats["benchmark_total_return"] = float(benchmark_equity.iloc[-1] - 1.0)
            stats["excess_return"] = stats["total_return"] - stats["benchmark_total_return"]

        return BacktestResult(
            equity_curve=equity,
            returns=strat_ret,
            positions=traded,
            trades=turnover,
            stats=stats,
            benchmark_equity=benchmark_equity,
        )

    def _stats(self, ret: pd.Series, equity: pd.Series, positions: pd.Series) -> dict:
        n = len(ret)
        ppy = self.periods_per_year
        total_return = float(equity.iloc[-1] - 1.0) if n else 0.0
        years = n / ppy if ppy else np.nan
        cagr = float(equity.iloc[-1] ** (1.0 / years) - 1.0) if years and equity.iloc[-1] > 0 else np.nan

        vol = float(ret.std(ddof=1) * np.sqrt(ppy)) if n > 1 else np.nan
        mean_excess = ret.mean() - self.risk_free_rate / ppy
        sharpe = float(mean_excess / ret.std(ddof=1) * np.sqrt(ppy)) if n > 1 and ret.std(ddof=1) > 0 else np.nan

        downside = ret[ret < 0]
        sortino = (
            float(mean_excess / downside.std(ddof=1) * np.sqrt(ppy))
            if len(downside) > 1 and downside.std(ddof=1) > 0
            else np.nan
        )

        running_max = equity.cummax()
        drawdown = equity / running_max - 1.0
        max_dd = float(drawdown.min()) if n else np.nan
        calmar = float(cagr / abs(max_dd)) if max_dd and not np.isnan(cagr) and max_dd != 0 else np.nan

        # A "trade" = the position changing.  Win rate is over non-zero bars.
        trade_changes = positions.diff().abs() > 0
        num_trades = int(trade_changes.sum())
        active = ret[positions != 0]
        win_rate = float((active > 0).mean()) if len(active) else np.nan
        exposure = float((positions != 0).mean()) if n else np.nan

        return {
            "total_return": total_return,
            "cagr": cagr,
            "annual_volatility": vol,
            "sharpe": sharpe,
            "sortino": sortino,
            "max_drawdown": max_dd,
            "calmar": calmar,
            "win_rate": win_rate,
            "exposure": exposure,
            "num_trades": num_trades,
            "periods": n,
        }
