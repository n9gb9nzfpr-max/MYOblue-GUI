import type { Metadata } from "next";
import { PredictClient } from "./PredictClient";

type Props = { params: { ticker: string } };

export function generateMetadata({ params }: Props): Metadata {
  const t = params.ticker.toUpperCase();
  return {
    title:       `${t} Analysis — PULSE`,
    description: `AI-powered stock prediction and analysis for ${t} using real-time Polygon.io data`,
  };
}

export default function PredictPage({ params }: Props) {
  return <PredictClient ticker={params.ticker.toUpperCase()} />;
}
