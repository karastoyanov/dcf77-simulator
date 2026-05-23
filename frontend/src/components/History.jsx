export default function History({ history = [] }) {
  const show = history.slice(-30);

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4">
      <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-3">
        History — last 30 seconds
      </p>
      <div className="flex items-end gap-px h-14 bg-stone-50 rounded-lg px-2 py-1">
        {show.length === 0 && (
          <span className="text-xs text-stone-300 m-auto">Waiting for data…</span>
        )}
        {show.map((entry, i) => {
          const isLast = i === show.length - 1;
          const heightPct = entry.bit === 1 ? 80 : 35;
          return (
            <div
              key={i}
              title={`Sec ${entry.sec} = bit ${entry.bit}`}
              className="flex-1 rounded-sm transition-all duration-150"
              style={{
                height:     `${heightPct}%`,
                background: isLast ? "#ef4444" : entry.bit === 1 ? "#3b82f6" : "#d1d5db",
                alignSelf:  "flex-end",
              }}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-stone-300 font-mono mt-1 px-2">
        {show.length > 0 && (
          <>
            <span>{show[0]?.sec}s</span>
            <span>{show[show.length - 1]?.sec}s</span>
          </>
        )}
      </div>
    </div>
  );
}
