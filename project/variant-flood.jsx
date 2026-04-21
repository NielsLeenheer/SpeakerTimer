// variant-flood.jsx — "Flood Fill": entire screen becomes the stage color.
// Maximum glance-ability from distance. Playful bouncy transitions.

function VariantFlood() {
  const t = useSpeakerTimer();
  const color = tcStageColor(t.stage);
  if (t.phase === 'setup') return <FloodSetup t={t} />;
  return <FloodRun t={t} color={color} />;
}

function FloodSetup({ t }) {
  const [minutes, setMinutes] = React.useState(Math.round(t.totalMs / 60000));
  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '70px 24px 34px',
      boxSizing: 'border-box', alignItems: 'center',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 10 }}>
        <div style={{
          fontSize: 12, letterSpacing: 4, textTransform: 'uppercase',
          color: TC_COLOR.fgDim, fontWeight: 700,
        }}>Flood · v2</div>
        <div style={{
          fontFamily: "'Space Grotesk', system-ui", fontSize: 30, fontWeight: 700,
          marginTop: 8, letterSpacing: -0.6,
        }}>Dial it in.</div>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
        <TCDial minutes={minutes} onChange={setMinutes} min={1} max={90}
          accent={TC_COLOR.yellow} size={300} />
      </div>

      <div style={{
        width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 18,
      }}>
        {[5, 10, 15, 20, 30, 45].map((m) => (
          <button key={m} onClick={() => setMinutes(m)}
            style={{
              border: 'none', background: minutes === m ? TC_COLOR.fg : 'oklch(0.24 0.015 260)',
              color: minutes === m ? TC_COLOR.bg : TC_COLOR.fg,
              padding: '14px 0', borderRadius: 16, fontWeight: 700,
              fontFamily: "'Space Grotesk', system-ui", fontSize: 15, cursor: 'pointer',
            }}>{m} min</button>
        ))}
      </div>
      <button onClick={() => { t.setTotalMs(minutes * 60000); setTimeout(t.start, 0); }}
        style={{
          width: '100%', border: 'none', padding: '22px 24px', borderRadius: 999,
          background: TC_COLOR.fg, color: TC_COLOR.bg, fontSize: 22, fontWeight: 700,
          fontFamily: "'Space Grotesk', system-ui", cursor: 'pointer', letterSpacing: -0.3,
        }}>
        Let's go →
      </button>
    </div>
  );
}

function FloodRun({ t, color }) {
  const overtime = t.isOvertime;
  const fg = t.stage === 'green' || t.stage === 'yellow' ? 'oklch(0.18 0.02 260)' : '#fff';
  const fgDim = t.stage === 'green' || t.stage === 'yellow' ? 'oklch(0.25 0.02 260 / 0.7)' : 'rgba(255,255,255,0.75)';
  const btnBg = t.stage === 'green' || t.stage === 'yellow' ? 'oklch(0.18 0.02 260)' : 'rgba(255,255,255,0.18)';
  const btnFg = t.stage === 'green' || t.stage === 'yellow' ? '#fff' : '#fff';

  return (
    <div style={{
      height: '100%', background: color, color: fg,
      display: 'flex', flexDirection: 'column', padding: '60px 22px 28px', boxSizing: 'border-box',
      transition: 'background 0.7s cubic-bezier(.4,0,.2,1), color 0.5s',
      position: 'relative', overflow: 'hidden',
      animation: overtime ? 'flood-pulse 1.2s ease-in-out infinite' : 'none',
    }}>
      <style>{`
        @keyframes flood-pulse {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.25); }
        }
        @keyframes flood-wink {
          0% { transform: scale(0.96); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      {/* top */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{
          fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: fgDim, fontWeight: 700,
        }}>{t.phase === 'paused' ? 'Paused' : overtime ? '⚠ Overtime' : t.stage}</div>
        <button onClick={t.reset} style={{
          border: 'none', background: 'transparent', color: fgDim,
          fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer',
        }}>Reset ↺</button>
      </div>

      {/* big numerals */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{
          fontSize: 13, letterSpacing: 4, textTransform: 'uppercase', color: fgDim, fontWeight: 700, marginBottom: 6,
        }}>{overtime ? 'over by' : 'time left'}</div>
        <div key={t.stage /* re-animate on stage change */}
          style={{
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            fontSize: 128, fontWeight: 700, letterSpacing: -6, lineHeight: 0.95,
            color: fg, fontVariantNumeric: 'tabular-nums',
            animation: 'flood-wink .4s cubic-bezier(.4,2,.3,1)',
            textShadow: overtime ? '0 0 40px rgba(0,0,0,0.2)' : 'none',
          }}>{tcFmt(t.remainingMs, { showSign: overtime })}</div>
        {/* progress dots */}
        <div style={{ display: 'flex', gap: 4, marginTop: 36 }}>
          {Array.from({ length: 20 }).map((_, i) => {
            const done = i < Math.round((t.elapsedMs / t.totalMs) * 20);
            return <div key={i} style={{
              width: 10, height: 10, borderRadius: 10,
              background: done ? fg : `${fgDim}`, opacity: done ? 1 : 0.35,
              transition: 'background .3s',
            }} />;
          })}
        </div>
      </div>

      {/* footer: elapsed + controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontFamily: "'JetBrains Mono', monospace", fontSize: 14,
        color: fgDim, fontVariantNumeric: 'tabular-nums', marginBottom: 22,
      }}>
        <div>{tcFmt(t.elapsedMs)} elapsed</div>
        <div>target {tcFmt(t.totalMs)}</div>
      </div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'center' }}>
        <button onClick={t.phase === 'running' ? t.pause : t.resume}
          style={{
            flex: 1, border: 'none', borderRadius: 36,
            background: btnBg, color: btnFg,
            padding: '22px 20px', cursor: 'pointer',
            fontFamily: "'Space Grotesk', system-ui", fontSize: 20, fontWeight: 700,
            letterSpacing: 0.3, backdropFilter: 'blur(20px)',
            transition: 'background .3s',
          }}>
          {t.phase === 'running' ? '❙❙ Pause' : '▶ Resume'}
        </button>
      </div>
    </div>
  );
}

Object.assign(window, { VariantFlood });
