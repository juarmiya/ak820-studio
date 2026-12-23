import React from 'react';

interface AngleWheelProps {
  angle: number;
  onChange: (angle: number) => void;
}

export const AngleWheel: React.FC<AngleWheelProps> = ({ angle, onChange }) => {
  const wheelRef = React.useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = React.useState(false);

  const updateFromEvent = React.useCallback(
    (clientX: number, clientY: number) => {
      const el = wheelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rad = Math.atan2(clientY - cy, clientX - cx);
      let deg = Math.round((rad * 180) / Math.PI);
      if (deg < 0) deg += 360;
      onChange(deg);
    },
    [onChange],
  );

  React.useEffect(() => {
    if (!dragging) return;
    const move = (e: MouseEvent) => updateFromEvent(e.clientX, e.clientY);
    const up = () => setDragging(false);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, [dragging, updateFromEvent]);

  const rad = (angle * Math.PI) / 180;
  const kx = 40 + Math.cos(rad) * 28;
  const ky = 40 + Math.sin(rad) * 28;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-[0.16em] text-[#8A8A8A] uppercase">
          ÁNGULO
        </span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={0}
            max={359}
            value={angle}
            onChange={(e) => onChange(((Number(e.target.value) % 360) + 360) % 360)}
            className="w-14 bg-[#101010] border border-[#333] focus:border-studio-accent rounded px-2 py-0.5 text-xs font-mono text-white text-right outline-none"
          />
          <span className="text-xs text-[#8A8A8A]">°</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div
          ref={wheelRef}
          onMouseDown={(e) => {
            setDragging(true);
            updateFromEvent(e.clientX, e.clientY);
          }}
          className="w-20 h-20 rounded-full bg-[#101010] border border-[#333] relative cursor-pointer shrink-0 select-none"
        >
          <svg viewBox="0 0 80 80" className="w-full h-full">
            <circle cx="40" cy="40" r="28" fill="none" stroke="#2A2A2A" strokeWidth="2" />
            <line x1="40" y1="40" x2={kx} y2={ky} stroke="#F59E0B" strokeWidth="2" />
            <circle cx="40" cy="40" r="3" fill="#666" />
            <circle cx={kx} cy={ky} r="5" fill="#F59E0B" stroke="#0B0B0B" strokeWidth="1.5" />
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-1.5 flex-1">
          {[0, 45, 90, 180, 270, 315].map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => onChange(deg)}
              className={`py-1 rounded text-[10px] font-mono border transition-colors ${
                angle === deg
                  ? 'bg-[#261B0B] border-studio-accent text-studio-accent'
                  : 'bg-[#121212] border-[#2C2C2C] text-[#9A9A9A] hover:text-white'
              }`}
            >
              {deg}°
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
