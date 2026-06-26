import { Analyzer } from "@/components/Analyzer";

export default function PredictTickerPage({ params }: { params: { ticker: string } }) {
  return <Analyzer initialTicker={decodeURIComponent(params.ticker)} />;
}
