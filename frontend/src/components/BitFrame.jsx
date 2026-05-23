const GROUPS = [
  { range: [0,   0],  bg: "bg-violet-100", active: "bg-violet-700", label: { 0: "M" } },
  { range: [1,  14],  bg: "bg-stone-100",  active: "bg-stone-500",  label: {} },
  { range: [15, 16],  bg: "bg-violet-100", active: "bg-violet-700", label: { 15: "R", 16: "A" } },
  { range: [17, 19],  bg: "bg-violet-100", active: "bg-violet-700", label: { 17: "S", 18: "W", 19: "R" } },
  { range: [20, 20],  bg: "bg-violet-100", active: "bg-violet-700", label: { 20: "Z" } },
  { range: [21, 28],  bg: "bg-blue-100",   active: "bg-blue-700",   label: { 21: "min", 28: "Pm" } },
  { range: [29, 35],  bg: "bg-blue-100",   active: "bg-blue-700",   label: { 29: "hr",  35: "Ph" } },
  { range: [36, 41],  bg: "bg-green-100",  active: "bg-green-700",  label: { 36: "day" } },
  { range: [42, 44],  bg: "bg-green-100",  active: "bg-green-700",  label: { 42: "wd" } },
  { range: [45, 49],  bg: "bg-amber-100",  active: "bg-amber-700",  label: { 45: "mo" } },
  { range: [50, 57],  bg: "bg-amber-100",  active: "bg-amber-700",  label: { 50: "yr" } },
  { range: [58, 58],  bg: "bg-violet-100", active: "bg-violet-700", label: { 58: "Pd" } },
];

function groupFor(i) {
  return GROUPS.find(g => i >= g.range[0] && i <= g.range[1]) || GROUPS[1];
}

const LEGEND = [
  { color: "bg-violet-600", label: "control" },
  { color: "bg-blue-600",   label: "minutes / hours" },
  { color: "bg-green-600",  label: "day / day of week" },
  { color: "bg-amber-600",  label: "month / year" },
];

export default function BitFrame({ bits = [], curBit = -1 }) {
  const progress = curBit >= 0 ? (curBit / 58) * 100 : 0;

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4 mb-3">
      <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-2">
        DCF77 bit frame — 59 bits / minute
      </p>

      {/* Прогрес лента */}
      <div className="relative h-1.5 bg-stone-100 rounded-full mb-3 overflow-visible">
        <div
          className="absolute top-0 left-0 h-full bg-teal-500 rounded-full transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
        {curBit >= 0 && (
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-red-500 rounded-full -ml-1.5 transition-all duration-100"
            style={{ left: `${progress}%` }}
          />
        )}
      </div>

      {/* Битови клетки */}
      <div className="flex gap-px mb-1">
        {bits.map((bit, i) => {
          const g       = groupFor(i);
          const isOne   = bit === 1;
          const isCur   = i === curBit;
          const lbl     = g.label[i] ?? (i % 10 === 0 ? String(i) : "");

          return (
            <div
              key={i}
              title={`Bit ${i} = ${bit}${g.label[i] ? ` [${g.label[i]}]` : ""}`}
              className={[
                "bit-cell flex-1 h-8 rounded-sm flex items-center justify-center",
                isOne ? g.active : g.bg,
                isCur ? "ring-2 ring-red-500 ring-offset-1 z-10" : "",
              ].join(" ")}
            >
              {lbl && (
                <span
                  className={`text-[8px] leading-none font-mono font-semibold select-none
                    ${isOne ? "text-white/90" : "text-stone-400"}`}
                >
                  {lbl}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Индекси */}
      <div className="flex gap-px mb-3">
        {bits.map((_, i) => (
          <div key={i} className="flex-1 text-center">
            {(i % 10 === 0 || i === curBit) && (
              <span
                className={`text-[8px] font-mono ${i === curBit ? "text-red-500 font-bold" : "text-stone-300"}`}
              >
                {i}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Легенда */}
      <div className="flex gap-4 flex-wrap">
        {LEGEND.map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded-sm ${color}`} />
            <span className="text-xs text-stone-400">{label}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-stone-200 ring-2 ring-red-500" />
          <span className="text-xs text-stone-400">current second</span>
        </div>
      </div>
    </div>
  );
}
