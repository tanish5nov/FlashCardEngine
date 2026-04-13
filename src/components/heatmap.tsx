type HeatmapPoint = {
  date: string;
  value: number;
  reviews: number;
  tests: number;
};

export function Heatmap({ points }: { points: HeatmapPoint[] }) {
  return (
    <div className="inline-grid grid-cols-7 gap-px">
      {points.map((point) => (
        <div key={point.date} className="group relative">
          <div
            className="size-4 rounded-[4px] border border-[var(--border)] sm:size-5"
            style={{ backgroundColor: heatColor(point.value) }}
          />
          <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[var(--foreground)] px-2 py-1 text-xs text-white shadow-lg group-hover:block">
            {formatTooltip(point)}
          </div>
        </div>
      ))}
    </div>
  );
}

function formatTooltip(point: HeatmapPoint) {
  const date = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${point.date}T00:00:00`));

  return `${date}: ${point.reviews} questions practised, ${point.tests} tests taken`;
}

function heatColor(value: number) {
  if (value >= 20) return "#0f7a44";
  if (value >= 12) return "#2ea35f";
  if (value >= 6) return "#67c27f";
  if (value >= 1) return "#b7e4bf";
  return "#f2eadf";
}
