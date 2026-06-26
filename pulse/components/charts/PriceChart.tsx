"use client";
import { useState, useEffect } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { T } from "@/lib/theme";
import { Spinner } from "@/components/ui/Spinner";
import type { ChartRange, OHLCBar } from "@/types";

const RANGES: ChartRange[] = ["1D", "1W", "1M", "3M", "1Y"];

type Props = { ticker: string };

function formatXAxis(t: number, range: ChartRange) {
  const d = new Date(t);
  if (range === "1D") return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (range === "1Y") return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function PriceChart({ ticker }: Props) {
  const [range, setRange]     = useState<ChartRange>("1M");
  const [bars, setBars]       = useState<OHLCBar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    fetch(`/api/chart?ticker=${ticker}&range=${range}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error);
        setBars(d.bars ?? []);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [ticker, range]);

  if (!bars.length && !loading) {
    return (
      <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ color: T.muted, fontSize: 12 }}>
          {error ? `Chart unavailable: ${error}` : "No chart data"}
        </span>
      </div>
    );
  }

  const isUp = bars.length >= 2 && bars[bars.length - 1].c >= bars[0].c;
  const lineColor = isUp ? T.green : T.red;

  const chartData = bars.map(b => ({ t: b.t, price: b.c, vol: b.v }));
  const prices    = bars.map(b => b.c);
  const minP      = Math.min(...prices) * 0.999;
  const maxP      = Math.max(...prices) * 1.001;

  return (
    <div>
      {/* Range selector */}
      <div style={{ display: "flex", gap: 6, marginBottom: 14, justifyContent: "flex-end" }}>
        {RANGES.map(r => (
          <button
            key={r}
            onClick={() => setRange(r)}
            style={{
              background:    r === range ? `${lineColor}20` : "none",
              border:        `1px solid ${r === range ? lineColor : T.dim}`,
              borderRadius:  4,
              padding:       "3px 10px",
              color:         r === range ? lineColor : T.muted,
              fontSize:      11,
              fontWeight:    700,
              cursor:        "pointer",
              fontFamily:    "monospace",
              letterSpacing: 0.5,
            }}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div style={{ height: 200, position: "relative" }}>
        {loading && (
          <div
            style={{
              position:       "absolute",
              inset:          0,
              display:        "flex",
              alignItems:     "center",
              justifyContent: "center",
              background:     `${T.card}CC`,
              zIndex:         1,
            }}
          >
            <Spinner size={20} />
          </div>
        )}
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={lineColor} stopOpacity={0.15} />
                <stop offset="95%" stopColor={lineColor} stopOpacity={0}    />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="t"
              tickFormatter={t => formatXAxis(t, range)}
              tick={{ fill: T.muted, fontSize: 9 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[minP, maxP]}
              tickFormatter={v => `$${v.toFixed(0)}`}
              tick={{ fill: T.muted, fontSize: 9 }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip
              contentStyle={{
                background:   T.card,
                border:       `1px solid ${T.border}`,
                borderRadius: 8,
                color:        T.text,
                fontSize:     12,
                fontFamily:   "monospace",
              }}
              labelFormatter={t => new Date(t).toLocaleString()}
              formatter={(v: number) => [`$${v.toFixed(2)}`, "Price"]}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={lineColor}
              strokeWidth={1.5}
              fill="url(#chartGrad)"
              dot={false}
              activeDot={{ r: 4, fill: lineColor, stroke: T.bg }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
