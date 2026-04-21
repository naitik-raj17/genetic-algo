interface FitnessPoint {
  generation: number;
  best: number;
  average: number;
}

interface FitnessChartProps {
  data: FitnessPoint[];
}

export function FitnessChart({ data }: FitnessChartProps) {
  const width = 460;
  const height = 160;
  const pad = 18;
  const min = Math.min(...data.map((d) => Math.min(d.best, d.average)));
  const max = Math.max(...data.map((d) => Math.max(d.best, d.average)));
  const range = Math.max(1, max - min);

  const toX = (index: number): number => {
    if (data.length <= 1) return pad;
    return pad + (index / (data.length - 1)) * (width - pad * 2);
  };

  const toY = (value: number): number => height - pad - ((value - min) / range) * (height - pad * 2);

  const line = (key: "best" | "average"): string =>
    data.map((d, i) => `${toX(i)},${toY(d[key])}`).join(" ");

  return (
    <div className="chart-panel">
      <div className="panel-title">Fitness (last 60 generations)</div>
      <svg viewBox={`0 0 ${width} ${height}`} className="chart">
        <polyline points={line("average")} className="avg-line" />
        <polyline points={line("best")} className="best-line" />
      </svg>
      <div className="chart-legend">
        <span className="best-legend">Best</span>
        <span className="avg-legend">Average</span>
      </div>
    </div>
  );
}
