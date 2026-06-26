export function fmtVol(n?: number | null): string {
  if (!n) return "—";
  if (n >= 1e9) return (n / 1e9).toFixed(1) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(n);
}

export function fmtMktCap(n?: number | null): string {
  if (!n) return "—";
  if (n >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
  if (n >= 1e9)  return "$" + (n / 1e9).toFixed(1) + "B";
  if (n >= 1e6)  return "$" + (n / 1e6).toFixed(0) + "M";
  return "$" + n.toFixed(0);
}

export function fmtPrice(n?: number | null): string {
  if (n == null) return "—";
  return "$" + n.toFixed(2);
}

export function fmtPct(n?: number | null, signed = true): string {
  if (n == null) return "—";
  const s = signed && n >= 0 ? "+" : "";
  return `${s}${n.toFixed(2)}%`;
}

export function dateRangeFor(range: "1D" | "1W" | "1M" | "3M" | "1Y"): { from: string; to: string } {
  const to   = new Date();
  const from = new Date();
  const map  = { "1D": 1, "1W": 7, "1M": 30, "3M": 90, "1Y": 365 };
  from.setDate(from.getDate() - map[range]);
  return {
    from: from.toISOString().split("T")[0],
    to:   to.toISOString().split("T")[0],
  };
}

export function extractJSON(text: string): object | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try { return JSON.parse(match[0]); } catch { return null; }
}

export function extractJSONArray(text: string): unknown[] | null {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return null;
  try { return JSON.parse(match[0]); } catch { return null; }
}
