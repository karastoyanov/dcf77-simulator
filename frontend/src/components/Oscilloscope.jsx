import { useRef, useEffect } from "react";

export default function Oscilloscope({ osc = [], bitVal = 0, ms = 0, pulseMs = 100 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || osc.length === 0) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Фон
    ctx.fillStyle = "#f8f8f6";
    ctx.fillRect(0, 0, W, H);

    // Мрежа
    ctx.strokeStyle = "#e7e5e0";
    ctx.lineWidth = 0.5;
    for (let gx = 0; gx <= W; gx += W / 10) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();

    // Зона на импулса
    const pulseEndX = W * (pulseMs / 1000);
    ctx.fillStyle = "rgba(239,68,68,0.08)";
    ctx.fillRect(0, 0, pulseEndX, H);
    ctx.strokeStyle = "rgba(239,68,68,0.3)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pulseEndX, 0); ctx.lineTo(pulseEndX, H); ctx.stroke();
    ctx.setLineDash([]);

    // Сигнал
    const mid = H / 2;
    const amp = H * 0.36;
    ctx.beginPath();
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2;
    osc.forEach((y, i) => {
      const px = (i / osc.length) * W;
      const py = mid - y * amp;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Текуща позиция
    const progressX = Math.min((ms / 1000) * W, W);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(progressX, 0); ctx.lineTo(progressX, H); ctx.stroke();

    // Надписи
    ctx.font = "bold 10px monospace";
    ctx.fillStyle = "#ef4444";
    ctx.fillText(`${pulseMs}ms ↓`, 6, 14);
    ctx.fillStyle = "#16a34a";
    ctx.fillText("пълен сигнал →", pulseEndX + 6, 14);

  }, [osc, ms, pulseMs]);

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest">
          Осцилоскоп — импулсен сигнал
        </p>
        <span
          className={`text-xs font-mono font-semibold px-2 py-0.5 rounded-full ${
            bitVal === 1
              ? "bg-blue-100 text-blue-800"
              : "bg-stone-100 text-stone-500"
          }`}
        >
          бит = {bitVal}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={600}
        height={100}
        className="w-full rounded-lg"
      />
      <div className="flex gap-4 mt-2 text-xs text-stone-400">
        <span>Бит 0 → 100ms намален</span>
        <span>Бит 1 → 200ms намален</span>
        <span className="ml-auto text-stone-300">{ms}ms</span>
      </div>
    </div>
  );
}
