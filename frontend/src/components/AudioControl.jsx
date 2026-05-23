const CARRIERS = [
  { hz: 15500, label: "15 500 Hz  (5th harmonic → 77.5 kHz)" },
  { hz: 11071, label: "11 071 Hz  (7th harmonic → 77.5 kHz)" },
  { hz:  8611, label:  "8 611 Hz  (9th harmonic → 77.5 kHz)" },
];

const WAVEFORMS = [
  { type: "square",   label: "Square   (most harmonics)" },
  { type: "triangle", label: "Triangle (soft harmonics)" },
  { type: "sine",     label: "Sine     (clean tone)" },
];

export default function AudioControl({
  active,
  onStart, onStop,
  carrier, onCarrierChange,
  waveform, onWaveformChange,
  volume, onVolumeChange,
}) {
  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col gap-3">

      {/* Top row — label + selects + start/stop */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-0.5">
            Audio Sync — DCF77
          </p>
          <p className="text-xs text-stone-500">
            {active
              ? "Transmitting — hold the headphone cable or earpiece flat against the watch"
              : "Generates a near-field 77.5 kHz subharmonic via audio output to sync a radio-controlled watch"}
          </p>
        </div>

        <select
          value={carrier}
          onChange={e => onCarrierChange(Number(e.target.value))}
          disabled={active}
          className="text-xs font-mono bg-stone-100 text-stone-700 rounded-lg px-3 py-2 border-0 outline-none disabled:opacity-40 shrink-0"
        >
          {CARRIERS.map(({ hz, label }) => (
            <option key={hz} value={hz}>{label}</option>
          ))}
        </select>

        <select
          value={waveform}
          onChange={e => onWaveformChange(e.target.value)}
          disabled={active}
          className="text-xs font-mono bg-stone-100 text-stone-700 rounded-lg px-3 py-2 border-0 outline-none disabled:opacity-40 shrink-0"
        >
          {WAVEFORMS.map(({ type, label }) => (
            <option key={type} value={type}>{label}</option>
          ))}
        </select>

        <button
          onClick={active ? onStop : onStart}
          className={`text-sm font-semibold px-5 py-2 rounded-lg transition-colors shrink-0 ${
            active
              ? "bg-red-100 text-red-700 hover:bg-red-200"
              : "bg-teal-100 text-teal-700 hover:bg-teal-200"
          }`}
        >
          {active ? "■ Stop" : "▶ Start"}
        </button>
      </div>

      {/* Gain row — adjustable while running */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-stone-400 w-10 shrink-0">Gain</span>
        <input
          type="range"
          min="0.1"
          max="1.5"
          step="0.05"
          value={volume}
          onChange={e => onVolumeChange(Number(e.target.value))}
          className="flex-1 accent-teal-600"
        />
        <span className="text-xs font-mono text-stone-600 w-9 text-right shrink-0">
          {Math.round(volume * 100)}%
        </span>
        {volume > 1.0 && (
          <span className="text-xs bg-amber-100 text-amber-700 font-semibold px-2 py-0.5 rounded-full shrink-0">
            overdrive
          </span>
        )}
      </div>

    </div>
  );
}
