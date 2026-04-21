// timer-core.jsx — shared state + hooks + utilities for all three variations

// ─────────────────────────────────────────────────────────────
// Palette (stage-visible, playful)
// ─────────────────────────────────────────────────────────────
const TC_COLOR = {
  green:  'oklch(0.78 0.19 145)',
  yellow: 'oklch(0.88 0.18 95)',
  orange: 'oklch(0.75 0.19 55)',
  red:    'oklch(0.68 0.25 25)',
  bg:     'oklch(0.16 0.012 260)',
  bgSoft: 'oklch(0.22 0.015 260)',
  fg:     'oklch(0.97 0.005 80)',
  fgDim:  'oklch(0.72 0.01 260)',
  line:   'oklch(0.32 0.015 260)',
};

// fmt helpers — tabular, stage-legible
function tcFmt(totalMs, { showSign = false, alwaysHours = false } = {}) {
  const neg = totalMs < 0;
  const s = Math.abs(Math.round(totalMs / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  const core = (h || alwaysHours)
    ? `${h}:${pad(m)}:${pad(sec)}`
    : `${pad(m)}:${pad(sec)}`;
  return (showSign ? (neg ? '−' : '+') : '') + core;
}

// Color stage from remaining ratio + configured thresholds (fractions of total).
// thresholds.yellow / .orange / .red are fractions of remaining (e.g. 0.5, 0.2, 0.1)
function tcStage(remainingMs, totalMs, thresholds) {
  if (remainingMs <= 0) return 'overtime';
  const ratio = totalMs > 0 ? remainingMs / totalMs : 0;
  if (ratio <= thresholds.red) return 'red';
  if (ratio <= thresholds.orange) return 'orange';
  if (ratio <= thresholds.yellow) return 'yellow';
  return 'green';
}

function tcStageColor(stage) {
  if (stage === 'green') return TC_COLOR.green;
  if (stage === 'yellow') return TC_COLOR.yellow;
  if (stage === 'orange') return TC_COLOR.orange;
  return TC_COLOR.red;
}

// ─────────────────────────────────────────────────────────────
// useSpeakerTimer — the shared timer engine
// Drives a phase machine: 'setup' → 'running' | 'paused' → 'done'
// Also tracks agenda segments (with individual or auto-split durations).
// ─────────────────────────────────────────────────────────────
function useSpeakerTimer(initial = {}) {
  const [phase, setPhase] = React.useState('setup');   // setup|running|paused|done
  const [totalMs, setTotalMs] = React.useState(initial.totalMs ?? 15 * 60_000);
  const [thresholds, setThresholds] = React.useState(
    initial.thresholds ?? { yellow: 0.5, orange: 0.2, red: 0.1 }
  );
  const [segments, setSegments] = React.useState(initial.segments ?? []); // [{id,label,ms}]
  const [currentSeg, setCurrentSeg] = React.useState(0);

  // tick state
  const [now, setNow] = React.useState(Date.now());
  const startRef = React.useRef(null);   // Date.now when running started
  const accRef = React.useRef(0);        // accumulated elapsed ms before current run

  React.useEffect(() => {
    if (phase !== 'running') return;
    let raf;
    const loop = () => { setNow(Date.now()); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const elapsedMs = phase === 'running'
    ? accRef.current + (now - (startRef.current || now))
    : accRef.current;
  const remainingMs = totalMs - elapsedMs;
  const stage = tcStage(remainingMs, totalMs, thresholds);

  // actions
  const start = React.useCallback(() => {
    startRef.current = Date.now();
    setPhase('running');
  }, []);
  const pause = React.useCallback(() => {
    accRef.current = accRef.current + (Date.now() - (startRef.current || Date.now()));
    startRef.current = null;
    setPhase('paused');
  }, []);
  const resume = React.useCallback(() => {
    startRef.current = Date.now();
    setPhase('running');
  }, []);
  const reset = React.useCallback(() => {
    accRef.current = 0;
    startRef.current = null;
    setCurrentSeg(0);
    setPhase('setup');
  }, []);
  const restartRunning = React.useCallback(() => {
    accRef.current = 0;
    startRef.current = Date.now();
    setCurrentSeg(0);
    setPhase('running');
  }, []);
  const jumpToSegment = React.useCallback((idx) => {
    if (!segments.length) return;
    const offset = segments.slice(0, idx).reduce((s, seg) => s + seg.ms, 0);
    accRef.current = offset;
    if (phase === 'running') startRef.current = Date.now();
    setCurrentSeg(idx);
  }, [segments, phase]);

  // auto-advance segment based on elapsed
  React.useEffect(() => {
    if (!segments.length) return;
    let cum = 0;
    for (let i = 0; i < segments.length; i++) {
      cum += segments[i].ms;
      if (elapsedMs < cum) { if (i !== currentSeg) setCurrentSeg(i); return; }
    }
    if (currentSeg !== segments.length - 1) setCurrentSeg(segments.length - 1);
  }, [elapsedMs, segments]);

  // Keep-awake (Wake Lock API) while running
  React.useEffect(() => {
    if (phase !== 'running') return;
    let lock = null, cancelled = false;
    (async () => {
      try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) {}
    })();
    return () => { cancelled = true; if (lock && lock.release) lock.release().catch(() => {}); };
  }, [phase]);

  return {
    phase, totalMs, setTotalMs,
    thresholds, setThresholds,
    segments, setSegments, currentSeg,
    elapsedMs, remainingMs, stage,
    start, pause, resume, reset, restartRunning, jumpToSegment,
    isOvertime: remainingMs <= 0,
  };
}

// ─────────────────────────────────────────────────────────────
// Dial — scroll/drag to set a duration (in minutes).
// Used by every variation's setup screen.
// ─────────────────────────────────────────────────────────────
function TCDial({ minutes, onChange, min = 1, max = 120, accent = TC_COLOR.green, size = 260 }) {
  const ref = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);

  // Map angle (-135..+135 deg around the bottom 270° arc) to minutes
  const toAngle = (m) => {
    const t = (m - min) / (max - min);
    return -135 + t * 270;
  };
  const fromAngle = (deg) => {
    const t = Math.min(1, Math.max(0, (deg + 135) / 270));
    return Math.round(min + t * (max - min));
  };

  const onPointer = (e) => {
    const r = ref.current.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = top, +ve = clockwise
    deg = Math.max(-135, Math.min(135, deg));
    onChange(fromAngle(deg));
  };

  const onWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -1 : 1;
    onChange(Math.min(max, Math.max(min, minutes + delta)));
  };

  // Ticks: 12 major around the arc, labelled at 0/25/50/75/100% of range
  const arcStart = -135, arcEnd = 135;
  const ticks = [];
  for (let i = 0; i <= 54; i++) {
    const deg = arcStart + (i / 54) * (arcEnd - arcStart);
    const major = i % 9 === 0;
    ticks.push({ deg, major });
  }
  const labels = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    deg: arcStart + t * (arcEnd - arcStart),
    val: Math.round(min + t * (max - min)),
  }));

  const angle = toAngle(minutes);
  const rad = size / 2;

  return (
    <div
      ref={ref}
      onWheel={onWheel}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); onPointer(e); }}
      onPointerMove={(e) => { if (dragging) onPointer(e); }}
      onPointerUp={(e) => { e.currentTarget.releasePointerCapture(e.pointerId); setDragging(false); }}
      style={{
        width: size, height: size, position: 'relative',
        touchAction: 'none', userSelect: 'none', cursor: dragging ? 'grabbing' : 'grab',
      }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} style={{ display: 'block' }}>
        {/* faint track */}
        <circle cx={rad} cy={rad} r={rad - 22}
          fill="none" stroke={TC_COLOR.line} strokeWidth="2"
          strokeDasharray={`${(270 / 360) * 2 * Math.PI * (rad - 22)} 9999`}
          transform={`rotate(${arcStart - 90} ${rad} ${rad})`}
          strokeLinecap="round"
        />
        {/* filled progress */}
        <circle cx={rad} cy={rad} r={rad - 22}
          fill="none" stroke={accent} strokeWidth="6"
          strokeDasharray={`${((angle - arcStart) / 360) * 2 * Math.PI * (rad - 22)} 9999`}
          transform={`rotate(${arcStart - 90} ${rad} ${rad})`}
          strokeLinecap="round"
        />
        {/* ticks */}
        {ticks.map((t, i) => {
          const a = (t.deg - 90) * Math.PI / 180;
          const r1 = rad - (t.major ? 14 : 10);
          const r2 = rad - (t.major ? 3 : 5);
          return (
            <line key={i}
              x1={rad + Math.cos(a) * r1} y1={rad + Math.sin(a) * r1}
              x2={rad + Math.cos(a) * r2} y2={rad + Math.sin(a) * r2}
              stroke={TC_COLOR.fgDim} strokeOpacity={t.major ? 0.55 : 0.22} strokeWidth={t.major ? 2 : 1}
            />
          );
        })}
        {/* labels */}
        {labels.map((l, i) => {
          const a = (l.deg - 90) * Math.PI / 180;
          const r = rad - 38;
          return (
            <text key={i} x={rad + Math.cos(a) * r} y={rad + Math.sin(a) * r}
              fill={TC_COLOR.fgDim} fontSize="12" fontFamily="'JetBrains Mono', monospace"
              textAnchor="middle" dominantBaseline="middle" opacity="0.6">{l.val}</text>
          );
        })}
        {/* thumb */}
        {(() => {
          const a = (angle - 90) * Math.PI / 180;
          const r = rad - 22;
          const tx = rad + Math.cos(a) * r;
          const ty = rad + Math.sin(a) * r;
          return (
            <>
              <circle cx={tx} cy={ty} r="14" fill={accent} />
              <circle cx={tx} cy={ty} r="14" fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="2" />
            </>
          );
        })()}
      </svg>
      {/* centre readout */}
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          fontFamily: "'JetBrains Mono', ui-monospace, monospace",
          fontSize: size * 0.26, fontWeight: 700, color: TC_COLOR.fg,
          fontVariantNumeric: 'tabular-nums', lineHeight: 1, letterSpacing: -2,
        }}>{minutes}</div>
        <div style={{
          fontSize: 13, letterSpacing: 3, textTransform: 'uppercase',
          color: TC_COLOR.fgDim, marginTop: 8, fontWeight: 600,
        }}>minutes</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Small reusable buttons
// ─────────────────────────────────────────────────────────────
function TCButton({ children, onClick, primary, danger, disabled, style }) {
  const [hover, setHover] = React.useState(false);
  const bg = primary
    ? (hover ? TC_COLOR.fg : 'oklch(0.95 0.005 80)')
    : danger
    ? 'oklch(0.35 0.08 25)'
    : (hover ? 'oklch(0.28 0.015 260)' : 'oklch(0.24 0.015 260)');
  const fg = primary ? TC_COLOR.bg : TC_COLOR.fg;
  return (
    <button disabled={disabled}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
      onClick={onClick}
      style={{
        border: 'none', borderRadius: 999, padding: '14px 22px',
        background: bg, color: fg, opacity: disabled ? 0.4 : 1,
        fontFamily: "'Space Grotesk', system-ui", fontWeight: 600, fontSize: 15,
        letterSpacing: 0.3, cursor: disabled ? 'default' : 'pointer',
        transition: 'background .15s, transform .1s',
        ...style,
      }}>{children}</button>
  );
}

function TCIconBtn({ icon, label, onClick, active }) {
  return (
    <button onClick={onClick}
      style={{
        border: 'none', background: active ? TC_COLOR.fg : 'oklch(0.24 0.015 260)',
        color: active ? TC_COLOR.bg : TC_COLOR.fg,
        width: 56, height: 56, borderRadius: 28,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', fontSize: 20, fontWeight: 700,
        fontFamily: "'Space Grotesk', system-ui",
      }}
      aria-label={label}>{icon}</button>
  );
}

Object.assign(window, {
  TC_COLOR, tcFmt, tcStage, tcStageColor,
  useSpeakerTimer, TCDial, TCButton, TCIconBtn,
});
