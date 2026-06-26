"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { T } from "@/lib/theme";
import { fetchChart } from "@/lib/client-api";
import type { ChartRange, OHLCBar } from "@/lib/types";
import { Spinner } from "./ui";

const RANGES: ChartRange[] = ["1D", "1W", "1M", "3M", "1Y"];

export function PriceChart({ ticker }: { ticker: string }) {
  const [range, setRange] = useState<ChartRange>("1M");
  const [bars, setBars] = useState<OHLCBar[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchChart(ticker, range).then((b) => {
      if (!cancelled) {
        setBars(b);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ticker, range]);

  const { data, up, first, last } = useMemo(() => {
    const d = bars.map((b) => ({ t: b.t, c: b.c }));
    const f = d[0]?.c ?? 0;
    const l = d[d.length - 1]?.c ?? 0;
    return { data: d, up: l >= f, first: f, last: l };
  }, [bars]);

  const color = up ? T.green : T.red;
  const pct = first ? (((last - first) / first) * 100).toFixed(2) : "0.00";

  const fmtX = (t: number) => {
    const d = new Date(t);
    if (range === "1D" || range === "1W")
      return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 12,
        padding: "16px 12px 10px",
        marginBottom: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0 6px 10px",
        }}
      >
        <span
          style={{
            color: T.muted,
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          Price · {range}
        </span>
        <span style={{ color, fontSize: 12, fontWeight: 800, fontFamily: "monospace" }}>
          {up ? "+" : ""}
          {pct}%
        </span>
      </div>

      <div style={{ height: 200 }}>
        {loading ? (
          <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center" }}>
            <Spinner size={24} />
          </div>
        ) : data.length === 0 ? (
          <div
            style={{
              display: "flex",
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              color: T.muted,
              fontSize: 12,
            }}
          >
            No chart data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 6, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="t"
                tickFormatter={fmtX}
                tick={{ fill: T.muted, fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                minTickGap={40}
              />
              <YAxis
                domain={["dataMin", "dataMax"]}
                tick={{ fill: T.muted, fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                width={44}
                tickFormatter={(v) => `$${Number(v).toFixed(0)}`}
                orientation="right"
              />
              {first > 0 && <ReferenceLine y={first} stroke={T.dim} strokeDasharray="3 3" />}
              <Tooltip
                contentStyle={{
                  background: T.surface,
                  border: `1px solid ${T.borderHi}`,
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelFormatter={(t) => new Date(Number(t)).toLocaleString()}
                formatter={(v: number) => [`$${Number(v).toFixed(2)}`, "Price"]}
              />
              <Area type="monotone" dataKey="c" stroke={color} strokeWidth={2} fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={{ display: "flex", gap: 6, marginTop: 8, padding: "0 4px" }}>
        {RANGES.map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            style={{
              flex: 1,
              background: r === range ? T.greenBg : "transparent",
              border: `1px solid ${r === range ? T.green + "60" : T.border}`,
              color: r === range ? T.green : T.muted,
              borderRadius: 6,
              padding: "6px 0",
              fontSize: 11,
              fontWeight: 700,
              fontFamily: "monospace",
              cursor: "pointer",
            }}
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}
