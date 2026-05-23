import { useState, useEffect } from "react";
import { useSSE }     from "./hooks/useSSE.js";
import { useHistory } from "./hooks/useHistory.js";
import { useAudio }   from "./hooks/useAudio.js";

import ClockBar      from "./components/ClockBar.jsx";
import BitFrame      from "./components/BitFrame.jsx";
import Oscilloscope  from "./components/Oscilloscope.jsx";
import History       from "./components/History.jsx";
import DecodedData   from "./components/DecodedData.jsx";
import BigBit        from "./components/BigBit.jsx";
import AudioControl  from "./components/AudioControl.jsx";

export default function App() {
  const { data, connected }        = useSSE("/api/stream");
  const { history, push }          = useHistory(30);
  const { active, start, stop, pulse, setVolume } = useAudio();
  const [carrier,  setCarrier]  = useState(15500);
  const [waveform, setWaveform] = useState("square");
  const [volume,   setVolumeState] = useState(1.0);

  const handleVolumeChange = (v) => {
    setVolumeState(v);
    setVolume(v);  // applies immediately even while running
  };

  useEffect(() => {
    if (data) push({ bit: data.bit_val, sec: data.sec });
  }, [data?.sec]);

  // Schedule the gain envelope at each new second (or when audio is first started).
  useEffect(() => {
    if (data) pulse(data.ms, data.pulse_ms);
  }, [data?.sec, active]);

  return (
    <div className="min-h-screen bg-stone-50 p-4">
      {/* Header */}
      <header className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-semibold text-stone-800 leading-tight">
            DCF77 Radio Time Signal Simulator
          </h1>
          <p className="text-xs text-stone-400">
            VUTP — Student and PhD Scientific Session 2026
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data?.ntp_ok && (
            <span className="text-xs bg-teal-100 text-teal-700 font-semibold px-2 py-1 rounded-full">
              NTP sync.
            </span>
          )}
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${
              connected
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-600"
            }`}
          >
            {connected ? "● connected" : "○ waiting..."}
          </span>
        </div>
      </header>

      {/* Clocks */}
      <ClockBar data={data} />

      {/* Bit Frame */}
      <BitFrame bits={data?.bits ?? []} curBit={data?.cur_bit ?? -1} />

      {/* Bottom area — three columns */}
      <div className="grid grid-cols-12 gap-3">

        {/* Left — oscilloscope + history */}
        <div className="col-span-5 flex flex-col gap-3">
          <Oscilloscope
            osc={data?.osc ?? []}
            bitVal={data?.bit_val ?? 0}
            ms={data?.ms ?? 0}
            pulseMs={data?.pulse_ms ?? 100}
          />
          <History history={history} />
        </div>

        {/* Center — decoded data */}
        <div className="col-span-3">
          <DecodedData decoded={data?.decoded} bits={data?.bits ?? []} />
        </div>

        {/* Right — big bit + parameters */}
        <div className="col-span-4">
          <BigBit data={data} />
        </div>
      </div>

      {/* Audio Sync */}
      <div className="mt-3">
        <AudioControl
          active={active}
          onStart={() => start(carrier, waveform, volume)}
          onStop={stop}
          carrier={carrier}
          onCarrierChange={setCarrier}
          waveform={waveform}
          onWaveformChange={setWaveform}
          volume={volume}
          onVolumeChange={handleVolumeChange}
        />
      </div>

      {/* Footer */}
      <footer className="mt-4 text-center text-xs text-stone-300">
        DCF77 @ 77.5 kHz · Mainflingen, DE · 50 kW ·&nbsp;
        {connected ? "SSE stream active" : "reconnecting..."}
      </footer>
    </div>
  );
}
