
function ResponseTimeChart({ history = [] }) {
  const chartData = [...history]
    .filter((item) => Number.isFinite(Number(item.response_time_ms)))
    .reverse();

  const maxTime = Math.max(
    ...chartData.map((item) => Number(item.response_time_ms)),
    1
  );

  const getBarColor = (status) => {
    if (status === "UP") return "bg-emerald-500";
    if (status === "SLOW") return "bg-amber-500";
    return "bg-red-500";
  };

  const formatTime = (value) => {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "N/A"
      : date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
  };

  return (
    <section className="rounded-2xl border border-[#E1EAE5] bg-white p-6 shadow-sm">

      <div className="mb-6">
        <h3 className="text-lg font-bold text-[#153D36]">
          Response Time Analytics
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Historical API response performance
        </p>
      </div>

      {chartData.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">
          No response-time history available.
        </div>
      ) : (
        <>
          <div className="flex h-48 items-end gap-3 border-b border-slate-200 pb-2">
            {chartData.map((item) => {
              const responseTime = Number(item.response_time_ms);

              const height = Math.max(
                (responseTime / maxTime) * 100,
                5
              );

              return (
                <div
                  key={item.id}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  title={`${responseTime} ms - ${item.result_status}`}
                >
                  <span className="text-xs font-semibold text-slate-600">
                    {responseTime} ms
                  </span>

                  <div
                    className={`w-full max-w-14 rounded-t-lg transition-all ${getBarColor(item.result_status)}`}
                    style={{ height: `${height}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex justify-between gap-2">
            {chartData.map((item) => (
              <span
                key={item.id}
                className="min-w-0 flex-1 truncate text-center text-xs text-slate-400"
              >
                {formatTime(item.checked_at)}
              </span>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Healthy
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Slow
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              Other results
            </span>
          </div>
        </>
      )}

    </section>
  );
}

export default ResponseTimeChart;
