// variant-liquid.jsx — "Liquid Bar": numerals dominate the top;
// a wobbly liquid level drains down the screen in the stage color.

function VariantLiquid() {
  const t = useSpeakerTimer({
    segments: [
      { id: 's1', label: 'Intro', ms: 3 * 60000 },
      { id: 's2', label: 'Deep dive', ms: 9 * 60000 },
      { id: 's3', label: 'Wrap-up', ms: 3 * 60000 },
    ],
  });
  const color = tcStageColor(t.stage);
  if (t.phase === 'setup') return <LiquidSetup t={t} />;
  return <LiquidRun t={t} color={color} />;
}

function LiquidSetup({ t }) {
  const [minutes, setMinutes] = React.useState(Math.round(t.totalMs / 60000));
  const [segs, setSegs] = React.useState(t.segments);

  const addSeg = () => setSegs([...segs, {
    id: 'seg' + Date.now(), label: 'New segment', ms: 3 * 60000,
  }]);
  const updateSeg = (i, patch) => setSegs(segs.map((s, j) => j === i ? { ...s, ...patch } : s));
  const removeSeg = (i) => setSegs(segs.filter((_, j) => j !== i));

  const totalFromSegs = segs.reduce((s, x) => s + x.ms, 0);
  const useSegs = segs.length > 0;

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '64px 22px 28px', boxSizing: 'border-box',
      overflowY: 'auto',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 12, letterSpacing: 4, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700 }}>
          Liquid · v3
        </div>
        <div style={{ fontFamily: "'Space Grotesk', system-ui", fontSize: 26, fontWeight: 700, marginTop: 6, letterSpacing: -0.4 }}>
          Your talk, in sips.
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4, marginBottom: 2 }}>
        <TCDial
          minutes={useSegs ? Math.round(totalFromSegs / 60000) : minutes}
          onChange={(m) => { setMinutes(m); if (useSegs) setSegs([]); }}
          min={1} max={90} accent={TC_COLOR.orange} size={220}
        />
      </div>

      {/* Segments */}
      <div style={{ marginTop: 6 }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim,
          fontWeight: 700, marginBottom: 10,
        }}>
          <span>Agenda{useSegs ? ` · ${segs.length}` : ''}</span>
          <button onClick={addSeg} style={{
            border: 'none', background: 'transparent', color: TC_COLOR.orange,
            fontSize: 11, letterSpacing: 2, fontWeight: 700, cursor: 'pointer',
          }}>+ Add</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {segs.map((s, i) => (
            <div key={s.id} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'oklch(0.22 0.015 260)', borderRadius: 14, padding: '10px 12px',
            }}>
              <div style={{ width: 6, height: 22, borderRadius: 3, background: TC_COLOR.orange, flexShrink: 0 }} />
              <input
                value={s.label}
                onChange={(e) => updateSeg(i, { label: e.target.value })}
                style={{
                  flex: 1, background: 'transparent', border: 'none', color: TC_COLOR.fg,
                  fontFamily: "'Space Grotesk', system-ui", fontSize: 15, fontWeight: 600,
                  outline: 'none', padding: 0,
                }}
              />
              <input
                type="number" min="1" max="120" value={Math.round(s.ms / 60000)}
                onChange={(e) => updateSeg(i, { ms: Math.max(1, +e.target.value) * 60000 })}
                style={{
                  width: 42, background: 'oklch(0.18 0.015 260)', border: 'none',
                  color: TC_COLOR.fg, textAlign: 'center', borderRadius: 6,
                  fontFamily: "'JetBrains Mono', monospace", fontSize: 14, padding: '6px 4px',
                  outline: 'none',
                }}
              />
              <span style={{ color: TC_COLOR.fgDim, fontSize: 11, letterSpacing: 1 }}>min</span>
              <button onClick={() => removeSeg(i)} style={{
                border: 'none', background: 'transparent', color: TC_COLOR.fgDim,
                cursor: 'pointer', fontSize: 18, padding: '0 4px',
              }}>×</button>
            </div>
          ))}
        </div>
      </div>

      {/* Thresholds card */}
      <div style={{ marginTop: 18 }}>
        <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700, marginBottom: 10 }}>
          Warnings
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {[
            { k: 'yellow', c: TC_COLOR.yellow, label: 'Heads up' },
            { k: 'orange', c: TC_COLOR.orange, label: 'Wrap soon' },
            { k: 'red',    c: TC_COLOR.red,    label: 'Last seconds' },
          ].map((row) => (
            <div key={row.k} style={{
              background: 'oklch(0.22 0.015 260)', borderRadius: 14, padding: 10,
              display: 'flex', flexDirection: 'column', gap: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 5, background: row.c }} />
                <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 1.5, color: TC_COLOR.fgDim, fontWeight: 700 }}>{row.label}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                <input type="number" min="1" max="100" step="1"
                  value={Math.round(t.thresholds[row.k] * 100)}
                  onChange={(e) => t.setThresholds({ ...t.thresholds, [row.k]: Math.min(0.99, Math.max(0.01, +e.target.value / 100)) })}
                  style={{
                    width: 44, background: 'oklch(0.18 0.015 260)', border: 'none',
                    color: TC_COLOR.fg, textAlign: 'center', borderRadius: 6,
                    fontFamily: "'JetBrains Mono', monospace", fontSize: 15, padding: '4px 2px',
                    fontWeight: 700, outline: 'none',
                  }} />
                <span style={{ color: TC_COLOR.fgDim, fontSize: 11 }}>%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 20 }} />

      <button onClick={() => {
        const total = useSegs ? totalFromSegs : minutes * 60000;
        t.setSegments(segs);
        t.setTotalMs(total);
        setTimeout(t.start, 0);
      }}
        style={{
          width: '100%', border: 'none', padding: '22px 24px', borderRadius: 28,
          background: TC_COLOR.orange, color: TC_COLOR.bg, fontSize: 20, fontWeight: 700,
          fontFamily: "'Space Grotesk', system-ui", cursor: 'pointer', letterSpacing: 0.2,
          boxShadow: '0 8px 32px oklch(0.75 0.19 55 / 0.35)', marginTop: 18,
        }}>
        Pour it
      </button>
    </div>
  );
}

function LiquidRun({ t, color }) {
  const overtime = t.isOvertime;
  const pct = overtime ? 0 : Math.max(0, Math.min(1, t.remainingMs / t.totalMs));
  const levelPct = Math.max(0, pct * 100);

  const seg = t.segments[t.currentSeg];
  const segEndMs = t.segments.slice(0, t.currentSeg + 1).reduce((s, x) => s + x.ms, 0);
  const segStartMs = segEndMs - (seg ? seg.ms : 0);
  const segProgress = seg ? (t.elapsedMs - segStartMs) / seg.ms : 0;

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '60px 22px 28px', boxSizing: 'border-box',
      position: 'relative', overflow: 'hidden',
    }}>
      <style>{`
        @keyframes liquid-wave {
          0%   { transform: translateX(0) scaleY(1); }
          50%  { transform: translateX(-25%) scaleY(1.02); }
          100% { transform: translateX(-50%) scaleY(1); }
        }
        @keyframes liquid-wave2 {
          0%   { transform: translateX(-50%) scaleY(1); }
          50%  { transform: translateX(-25%) scaleY(0.98); }
          100% { transform: translateX(0) scaleY(1); }
        }
        @keyframes liquid-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
      `}</style>

      {/* Liquid fill background */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        height: `${levelPct}%`, overflow: 'visible',
        transition: 'height .8s cubic-bezier(.4,.1,.3,1), background .7s',
        background: overtime ? TC_COLOR.red : color,
        pointerEvents: 'none',
      }}>
        {/* waves */}
        <svg viewBox="0 0 800 60" preserveAspectRatio="none" style={{
          position: 'absolute', top: -30, left: 0, width: '200%', height: 60,
          animation: 'liquid-wave 5s linear infinite',
        }}>
          <path d="M0,30 Q100,0 200,30 T400,30 T600,30 T800,30 L800,60 L0,60 Z" fill={overtime ? TC_COLOR.red : color} />
        </svg>
        <svg viewBox="0 0 800 60" preserveAspectRatio="none" style={{
          position: 'absolute', top: -24, left: 0, width: '200%', height: 50, opacity: 0.5,
          animation: 'liquid-wave2 7s linear infinite',
        }}>
          <path d="M0,30 Q100,60 200,30 T400,30 T600,30 T800,30 L800,60 L0,60 Z" fill={overtime ? TC_COLOR.red : color} />
        </svg>
      </div>

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>

        {/* top */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <div style={{
            fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700,
            mixBlendMode: 'difference',
          }}>{t.phase === 'paused' ? 'Paused' : overtime ? 'Overtime' : t.stage}</div>
          <button onClick={t.reset} style={{
            border: 'none', background: 'transparent', color: TC_COLOR.fgDim,
            fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer',
            mixBlendMode: 'difference',
          }}>Reset ↺</button>
        </div>

        {/* Main numeral */}
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center',
        }}>
          <div style={{
            fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: 3,
            color: TC_COLOR.fgDim, textTransform: 'uppercase', fontWeight: 700,
            mixBlendMode: 'difference', marginBottom: 6,
          }}>{overtime ? 'overtime' : 'remaining'}</div>
          <div style={{
            fontFamily: "'JetBrains Mono', monospace", fontSize: 104,
            fontWeight: 700, letterSpacing: -5, lineHeight: 0.92,
            color: TC_COLOR.fg, fontVariantNumeric: 'tabular-nums',
            mixBlendMode: 'difference',
            animation: overtime ? 'liquid-pulse 1s ease-in-out infinite' : 'none',
          }}>{tcFmt(t.remainingMs, { showSign: overtime })}</div>

          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between',
            fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: TC_COLOR.fgDim,
            mixBlendMode: 'difference',
          }}>
            <span>{tcFmt(t.elapsedMs)} in</span>
            <span>target {tcFmt(t.totalMs)}</span>
          </div>
        </div>

        {/* Segment strip */}
        {t.segments.length > 0 && (
          <div style={{
            background: 'oklch(0.2 0.015 260 / 0.72)', backdropFilter: 'blur(12px)',
            borderRadius: 18, padding: '12px 14px', marginBottom: 14,
            border: '1px solid oklch(0.95 0.01 260 / 0.08)',
          }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8,
            }}>
              <div style={{
                fontFamily: "'Space Grotesk', system-ui", fontSize: 17, fontWeight: 700,
                color: TC_COLOR.fg, letterSpacing: -0.3,
              }}>{seg ? seg.label : '—'}</div>
              <div style={{
                fontFamily: "'JetBrains Mono', monospace", fontSize: 12,
                color: TC_COLOR.fgDim, fontWeight: 600,
              }}>{t.currentSeg + 1}/{t.segments.length}</div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {t.segments.map((s, i) => {
                const isCur = i === t.currentSeg;
                const done = i < t.currentSeg;
                const fill = done ? 1 : isCur ? Math.max(0, Math.min(1, segProgress)) : 0;
                return (
                  <button key={s.id} onClick={() => t.jumpToSegment(i)}
                    style={{
                      flex: s.ms, height: 10, borderRadius: 5, border: 'none',
                      background: 'oklch(0.3 0.01 260)', padding: 0, overflow: 'hidden',
                      position: 'relative', cursor: 'pointer',
                    }}>
                    <div style={{
                      position: 'absolute', inset: 0,
                      width: `${fill * 100}%`, background: TC_COLOR.fg,
                      transition: 'width .5s linear',
                    }} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Controls */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={t.phase === 'running' ? t.pause : t.resume}
            style={{
              flex: 1, border: 'none', borderRadius: 999, padding: '20px',
              background: TC_COLOR.fg, color: TC_COLOR.bg,
              fontFamily: "'Space Grotesk', system-ui", fontSize: 18, fontWeight: 700,
              cursor: 'pointer', letterSpacing: 0.2,
            }}>{t.phase === 'running' ? '❙❙ Pause' : '▶ Resume'}</button>
          <button onClick={t.restartRunning}
            style={{
              border: 'none', borderRadius: 999, padding: '20px 22px',
              background: 'oklch(0.22 0.015 260 / 0.8)', color: TC_COLOR.fg,
              fontFamily: "'Space Grotesk', system-ui", fontSize: 18, fontWeight: 700,
              cursor: 'pointer', backdropFilter: 'blur(12px)',
            }}>↻</button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { VariantLiquid });
