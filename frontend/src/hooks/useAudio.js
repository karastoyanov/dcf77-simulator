import { useRef, useState, useCallback } from "react";

export function useAudio() {
  const [active, setActive] = useState(false);
  const ctxRef    = useRef(null);
  const oscRef    = useRef(null);
  const gainRef   = useRef(null);
  const volumeRef = useRef(1.0);

  const start = useCallback((carrierHz = 15500, oscType = "square", volume = 1.0) => {
    if (ctxRef.current) return;
    const ctx  = new AudioContext();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = oscType;
    osc.frequency.value = carrierHz;
    gain.gain.value = volume;
    volumeRef.current = volume;

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    ctxRef.current  = ctx;
    oscRef.current  = osc;
    gainRef.current = gain;
    setActive(true);
  }, []);

  const stop = useCallback(() => {
    try { oscRef.current?.stop(); } catch (_) {}
    ctxRef.current?.close();
    ctxRef.current  = null;
    oscRef.current  = null;
    gainRef.current = null;
    setActive(false);
  }, []);

  // Adjust gain live while running — useful for tuning while the watch is syncing.
  const setVolume = useCallback((vol) => {
    volumeRef.current = vol;
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setValueAtTime(vol, ctxRef.current.currentTime);
    }
  }, []);

  // Called on every new second to schedule the AM envelope for that second.
  // DCF77 spec: carrier drops to 15% amplitude for 100 ms (bit=0) or 200 ms (bit=1).
  const pulse = useCallback((ms, pulseMs) => {
    const gain = gainRef.current;
    const ctx  = ctxRef.current;
    if (!gain || !ctx) return;
    const vol = volumeRef.current;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    if (ms < pulseMs) {
      gain.gain.setValueAtTime(vol * 0.15, now);
      gain.gain.setValueAtTime(vol, now + (pulseMs - ms) / 1000);
    } else {
      gain.gain.setValueAtTime(vol, now);
    }
  }, []);

  return { active, start, stop, pulse, setVolume };
}
