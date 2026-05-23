export default function ClockBar({ data }) {
  if (!data) return null;

  const clocks = [
    { label: "UTC",                    val: data.utc,   sub: "Coordinated Universal Time" },
    { label: `Sofia — ${data.sofia_zone}`, val: data.sofia, sub: "Europe/Sofia" },
    { label: `DCF77 — ${data.cet_zone}`,   val: data.cet,   sub: data.date + "  " + data.dow },
  ];

  return (
    <div className="grid grid-cols-3 gap-3 mb-3">
      {clocks.map(({ label, val, sub }) => (
        <div key={label} className="bg-stone-100 rounded-xl px-4 py-3">
          <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">{label}</p>
          <p className="font-mono text-2xl font-semibold text-stone-800 tracking-tight">{val}</p>
          <p className="text-xs text-stone-400 mt-1">{sub}</p>
        </div>
      ))}
    </div>
  );
}
