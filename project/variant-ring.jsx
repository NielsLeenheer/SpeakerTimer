// variant-ring.jsx — "Classic Ring": giant tabular numerals with a colored
// progress ring around them. Most legible, most traditional.

function VariantRing() {
  const t = useSpeakerTimer();
  const color = tcStageColor(t.stage);
  const overtime = t.isOvertime;
  const ratio = t.totalMs > 0 ? Math.max(0, Math.min(1, t.remainingMs / t.totalMs)) : 0;

  if (t.phase === 'setup') {
    return <RingSetup t={t} />;
  }
  return <RingRun t={t} color={color} overtime={overtime} ratio={ratio} />;
}

function RingSetup({ t }) {
  const [minutes, setMinutes] = React.useState(Math.round(t.totalMs / 60000));
  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '70px 24px 34px', boxSizing: 'border-box',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div style={{ fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 600 }}>
          Set Your Talk
        </div>
        <div style={{ fontFamily: "'Space Grotesk', system-ui", fontSize: 26, fontWeight: 700, marginTop: 6, letterSpacing: -0.5 }}>
          How long you got?
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
        <TCDial minutes={minutes} onChange={setMinutes} min={1} max={90} accent={TC_COLOR.green} size={300} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 16 }}>
        {[5, 10, 15, 20, 30, 45].map((m) => (
          <button key={m} onClick={() => setMinutes(m)}
            style={{
              border: 'none', background: minutes === m ? TC_COLOR.fg : 'oklch(0.24 0.015 260)',
              color: minutes === m ? TC_COLOR.bg : TC_COLOR.fg,
              padding: '8px 14px', borderRadius: 999, fontWeight: 600,
              fontFamily: "'Space Grotesk', system-ui", fontSize: 13, cursor: 'pointer',
            }}>{m}m</button>
        ))}
      </div>
      <button onClick={() => { t.setTotalMs(minutes * 60000); setTimeout(t.start, 0); }}
        style={{
          width: '100%', border: 'none', padding: '20px 24px', borderRadius: 32,
          background: TC_COLOR.green, color: TC_COLOR.bg, fontSize: 20, fontWeight: 700,
          fontFamily: "'Space Grotesk', system-ui", cursor: 'pointer', letterSpacing: 0.3,
          boxShadow: '0 8px 24px oklch(0.75 0.18 145 / 0.4)',
        }}>
        Start ▸
      </button>
    </div>
  );
}

function RingRun({ t, color, overtime, ratio }) {
  const size = 340;
  const stroke = 18;
  const r = size / 2 - stroke;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - (overtime ? 1 : ratio));

  // pulse animation for overtime
  const pulse = overtime ? {
    animation: 'tc-pulse 1s ease-in-out infinite',
  } : {};

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '60px 20px 30px', boxSizing: 'border-box',
      position: 'relative', overflow: 'hidden',
    }}>
      <style>{`
        @keyframes tc-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>

      {/* stage label */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{
          fontSize: 12, letterSpacing: 3, textTransform: 'uppercase',
          color: t.phase === 'paused' ? TC_COLOR.fgDim : color, fontWeight: 700,
        }}>
          {t.phase === 'paused' ? '◼ Paused' : overtime ? 'Overtime' : t.stage}
        </div>
        <button onClick={t.reset} style={{
          border: 'none', background: 'transparent', color: TC_COLOR.fgDim,
          fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 600,
          cursor: 'pointer',
        }}>Reset ↺</button>
      </div>

      {/* Ring */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <div style={{ ...pulse, position: 'relative', width: size, height: size }}>
          <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
            <circle cx={size/2} cy={size/2} r={r}
              fill="none" stroke={TC_COLOR.line} strokeWidth={stroke} />
            <circle cx={size/2} cy={size/2} r={r}
              fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke 0.6s, stroke-dashoffset 0.3s linear' }}
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              fontSize: overtime ? 68 : 76, fontWeight: 700,
              letterSpacing: -3, lineHeight: 1,
              color: color, fontVariantNumeric: 'tabular-nums',
              transition: 'color .6s',
            }}>{tcFmt(t.remainingMs, { showSign: overtime })}</div>
            <div style={{
              fontSize: 11, letterSpacing: 2, textTransform: 'uppercase',
              color: TC_COLOR.fgDim, marginTop: 12, fontWeight: 600,
            }}>remaining</div>
          </div>
        </div>
      </div>

      {/* elapsed */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', padding: '0 16px', marginBottom: 24,
        fontFamily: "'JetBrains Mono', monospace", fontSize: 14,
        color: TC_COLOR.fgDim, fontVariantNumeric: 'tabular-nums',
      }}>
        <div><span style={{ letterSpacing: 2, textTransform: 'uppercase', fontSize: 10, marginRight: 8 }}>Elapsed</span>{tcFmt(t.elapsedMs)}</div>
        <div><span style={{ letterSpacing: 2, textTransform: 'uppercase', fontSize: 10, marginRight: 8 }}>Target</span>{tcFmt(t.totalMs)}</div>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'center' }}>
        <TCIconBtn icon={'−30'} label="Less 30s" onClick={() => {}} />
        <button onClick={t.phase === 'running' ? t.pause : t.resume}
          style={{
            border: 'none', borderRadius: 44,
            background: t.phase === 'running' ? 'oklch(0.28 0.015 260)' : color,
            color: t.phase === 'running' ? TC_COLOR.fg : TC_COLOR.bg,
            width: 88, height: 88, cursor: 'pointer',
            fontSize: 30, display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: t.phase === 'running' ? 'none' : `0 8px 24px ${color}`,
            transition: 'background .3s, color .3s',
          }}>
          {t.phase === 'running' ? '❙❙' : '▶'}
        </button>
        <TCIconBtn icon={'+30'} label="Plus 30s" onClick={() => {}} />
      </div>
    </div>
  );
}

Object.assign(window, { VariantRing });
