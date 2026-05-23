function ParamsTable() {
  const rows = [
    ["Transmitter",    "Mainflingen, DE"],
    ["Frequency",      "77.5 kHz (LF)"],
    ["Power",          "50 kW ERP"],
    ["Range",          "~2000 km"],
    ["Encoding",       "AM −14 dB + BCD"],
    ["Antenna",        "ferrite ~3 cm"],
    ["Oscillator",     "32.768 kHz"],
    ["Synchronization","1× daily (night)"],
  ];
  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4 mt-3">
      <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-3">
        DCF77 / Citizen Parameters
      </p>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between py-1.5 border-b border-stone-100 last:border-0">
          <span className="text-xs text-stone-400">{k}</span>
          <span className="text-xs font-mono font-semibold text-stone-700">{v}</span>
        </div>
      ))}
    </div>
  );
}

export default function BigBit({ data }) {
  if (!data) return null;

  const { sec, cur_bit, bit_val, ms, in_pulse, pulse_ms } = data;
  const minutePct = ((sec ?? 0) / 59) * 100;
  const pulsePct  = (pulse_ms / 1000) * 100;

  return (
    <div className="flex flex-col gap-3">
      {/* Голям показател */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 text-center">
        <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">
          Second {String(sec ?? 0).padStart(2, "0")} / 59 &nbsp;·&nbsp; Bit {cur_bit ?? 0}
        </p>

        <div
          className={`font-mono text-8xl font-bold leading-none my-3 transition-colors duration-100 ${
            bit_val === 1 ? "text-blue-600" : "text-stone-300"
          }`}
        >
          {bit_val ?? "—"}
        </div>

        <div
          className={`text-sm font-semibold rounded-full px-4 py-1 inline-block ${
            in_pulse
              ? "bg-red-100 text-red-700"
              : "bg-teal-100 text-teal-700"
          }`}
        >
          {in_pulse ? "reduced signal" : "full signal"}
        </div>

        <p className="text-xs text-stone-400 mt-3">
          {data.date} &nbsp; {data.dow}
        </p>
      </div>

      {/* Minute progress */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4">
        <div className="flex justify-between text-xs text-stone-400 mb-1.5">
          <span>Minute progress</span>
          <span className="font-mono">{sec}/59 sec</span>
        </div>
        <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-500 rounded-full transition-all duration-100"
            style={{ width: `${minutePct}%` }}
          />
        </div>

        {/* Pulse bar */}
        <div className="flex justify-between text-xs text-stone-400 mb-1.5 mt-3">
          <span>Pulse — {pulse_ms}ms</span>
          <span className="font-mono">{ms}ms</span>
        </div>
        <div className="h-2 bg-stone-100 rounded-full overflow-hidden relative">
          <div
            className="absolute top-0 left-0 h-full bg-red-300 rounded-full"
            style={{ width: `${pulsePct}%` }}
          />
          <div
            className="absolute top-0 left-0 h-full bg-blue-500 rounded-full transition-all duration-50"
            style={{ width: `${Math.min((ms / 1000) * 100, 100)}%` }}
          />
        </div>
      </div>

      <ParamsTable />
    </div>
  );
}
