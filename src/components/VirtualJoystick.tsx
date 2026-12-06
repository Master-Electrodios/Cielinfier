import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  disabled?: boolean;
  onMove: (x: number, z: number) => void;
  onDirectionPulse: (dir: 'left' | 'right' | 'up' | 'down') => void;
}

const OUTER_RADIUS = 62;
const MAX_KNOB_DIST = 44;
const PULSE_THRESHOLD = 0.54;
const RELEASE_THRESHOLD = 0.28;

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  disabled = false,
  onMove,
  onDirectionPulse,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastCardinalRef = useRef<'left' | 'right' | 'up' | 'down' | null>(null);

  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    // Account for any CSS scale transform applied by HUD Editor
    const scaleX = rect.width / (OUTER_RADIUS * 2) || 1;
    const scaleY = rect.height / (OUTER_RADIUS * 2) || 1;
    const rawDx = (clientX - cx) / scaleX;
    const rawDy = (clientY - cy) / scaleY;

    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, MAX_KNOB_DIST);
    const angle = Math.atan2(rawDy, rawDx);

    const kx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    setKnob({ x: kx, y: ky, active: true });

    const normX = kx / MAX_KNOB_DIST;
    const normZ = ky / MAX_KNOB_DIST;
    onMove(normX, normZ);

    // Detect clean cardinal directional flicks/pulses for combos & double-tap teleport
    const mag = Math.hypot(normX, normZ);
    if (mag >= PULSE_THRESHOLD) {
      let cardinal: 'left' | 'right' | 'up' | 'down';
      if (Math.abs(normX) >= Math.abs(normZ)) {
        cardinal = normX >= 0 ? 'right' : 'left';
      } else {
        cardinal = normZ >= 0 ? 'down' : 'up';
      }
      if (cardinal !== lastCardinalRef.current) {
        lastCardinalRef.current = cardinal;
        onDirectionPulse(cardinal);
      }
    } else if (mag < RELEASE_THRESHOLD) {
      lastCardinalRef.current = null;
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    lastCardinalRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={resetStick}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        width: OUTER_RADIUS * 2,
        height: OUTER_RADIUS * 2,
        touchAction: 'none',
      }}
      className={`relative rounded-full flex items-center justify-center border-2 transition-colors ${
        knob.active
          ? 'bg-sky-950/55 border-sky-400/90 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
          : 'bg-slate-950/65 border-slate-500/65 shadow-xl'
      }`}
    >
      {/* Subtle concentric track ring */}
      <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />

      {/* Subtle directional zone dots (visual guide, not buttons) */}
      <span className="absolute top-2 w-1.5 h-1.5 rounded-full bg-sky-300/45 pointer-events-none" />
      <span className="absolute bottom-2 w-1.5 h-1.5 rounded-full bg-sky-300/45 pointer-events-none" />
      <span className="absolute left-2 w-1.5 h-1.5 rounded-full bg-sky-300/45 pointer-events-none" />
      <span className="absolute right-2 w-1.5 h-1.5 rounded-full bg-sky-300/45 pointer-events-none" />

      {/* Floating slidable thumb knob */}
      <div
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className={`w-12 h-12 rounded-full border-2 pointer-events-none flex items-center justify-center transition-shadow ${
          knob.active
            ? 'bg-gradient-to-br from-sky-300 via-cyan-400 to-blue-600 border-white shadow-[0_0_18px_rgba(56,189,248,0.85)]'
            : 'bg-gradient-to-br from-slate-600 to-slate-900 border-slate-300/70 shadow-md'
        }`}
      >
        <div className="w-4 h-4 rounded-full bg-white/35" />
      </div>
    </div>
  );
};
