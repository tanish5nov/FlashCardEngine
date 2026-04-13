type TestsChartPoint = {
  date: string;
  label: string;
  count: number;
};

export function TestsLastFiveDaysChart({ points }: { points: TestsChartPoint[] }) {
  const maxCount = Math.max(...points.map((point) => point.count), 1);

  return (
    <div className="flex h-[101px] min-w-0 flex-1 flex-col rounded-[1.5rem] bg-[var(--card-strong)] p-4 sm:h-[125px]">
      <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
        Tests in last 5 days
      </p>
      <div className="mt-4 flex min-h-0 flex-1 items-end justify-between gap-3">
        {points.map((point) => {
          const height = Math.max((point.count / maxCount) * 100, point.count > 0 ? 16 : 6);

          return (
            <div key={point.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <div className="relative flex h-full w-full items-end justify-center">
                <div
                  className="w-full rounded-t-xl bg-[var(--accent)] transition-opacity group-hover:opacity-85"
                  style={{ height: `${height}%` }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[var(--foreground)] px-2 py-1 text-xs text-white shadow-lg group-hover:block">
                  {point.date}: {point.count} test{point.count === 1 ? "" : "s"}
                </div>
              </div>
              <p className="text-[11px] font-medium leading-none text-[var(--muted-foreground)]">
                {point.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
