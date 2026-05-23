function Row({ label, value, mono = true, accent }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-stone-100 last:border-0">
      <span className="text-xs text-stone-400">{label}</span>
      <span
        className={`text-sm font-semibold ${mono ? "font-mono" : ""} ${
          accent ?? "text-stone-800"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export default function DecodedData({ decoded, bits = [] }) {
  if (!decoded) return null;

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4 h-full">
      <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-3">
        Decoded Data
      </p>
      <Row label="Minutes"          value={String(decoded.min).padStart(2, "0")} accent="text-blue-700" />
      <Row label="Hours (CET)"      value={String(decoded.hr).padStart(2, "0")}  accent="text-blue-700" />
      <Row label="Day"              value={String(decoded.day).padStart(2, "0")} accent="text-green-700" />
      <Row label="Day of week"      value={decoded.dow}  mono={false} accent="text-green-700" />
      <Row label="Month"            value={decoded.month} mono={false} accent="text-amber-700" />
      <Row label="Year"             value={decoded.year}              accent="text-amber-700" />
      <Row
        label="CEST (summer)"
        value={decoded.dst ? "yes" : "no"}
        mono={false}
        accent={decoded.dst ? "text-teal-600" : "text-stone-400"}
      />
      <Row
        label="Min. parity"
        value={`${decoded.par_bit} ${decoded.par_ok ? "✓ OK" : "✗ ERROR"}`}
        mono={false}
        accent={decoded.par_ok ? "text-teal-600" : "text-red-600"}
      />
    </div>
  );
}
