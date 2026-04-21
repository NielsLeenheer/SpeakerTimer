// variant-ring-agenda.jsx — Three agenda-aware derivatives of "A · Classic Ring"
//
// A1 · Inline Strip — small agenda pill strip below the ring
// A2 · Dual Ring    — inner = section countdown, outer = overall talk
// A3 · Agenda Rail  — ring beside a vertical agenda list
//
// All share: RingSetupWithAgenda (dial overall time + edit segments)

// ─────────────────────────────────────────────────────────────
// Shared setup for all agenda-ring variants
// ─────────────────────────────────────────────────────────────
function RingSetupWithAgenda({ t, accent = TC_COLOR.green, title = 'Your talk' }) {
  const [segs, setSegs] = React.useState(t.segments.length ? t.segments : [
    { id: 's1', label: 'Intro',      ms: 2 * 60000 },
    { id: 's2', label: 'Main point', ms: 6 * 60000 },
    { id: 's3', label: 'Demo',       ms: 5 * 60000 },
    { id: 's4', label: 'Q & A',      ms: 2 * 60000 },
  ]);
  const totalMs = segs.reduce((s, x) => s + x.ms, 0);
  const totalMin = Math.max(1, Math.round(totalMs / 60000));

  const addSeg = () => setSegs([...segs, { id: 'seg' + Date.now(), label: 'New section', ms: 2 * 60000 }]);
  const patch = (i, p) => setSegs(segs.map((s, j) => j === i ? { ...s, ...p } : s));
  const remove = (i) => setSegs(segs.filter((_, j) => j !== i));
  const bumpMin = (i, d) => patch(i, { ms: Math.max(30000, segs[i].ms + d * 60000) });

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '62px 22px 28px', boxSizing: 'border-box',
      overflowY: 'auto',
    }}>
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700 }}>
          Set agenda
        </div>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4,
        }}>
          <div style={{ fontFamily: "'Space Grotesk', system-ui", fontSize: 26, fontWeight: 700, letterSpacing: -0.5 }}>{title}</div>
          <div style={{
            fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: accent,
            fontVariantNumeric: 'tabular-nums',
          }}>{totalMin}<span style={{ fontSize: 13, color: TC_COLOR.fgDim, marginLeft: 4, letterSpacing: 1 }}>min</span></div>
        </div>
      </div>

      {/* Distribution bar */}
      <div style={{
        display: 'flex', gap: 3, height: 8, borderRadius: 4, overflow: 'hidden',
        marginBottom: 14, background: 'oklch(0.22 0.015 260)',
      }}>
        {segs.map((s, i) => (
          <div key={s.id} style={{
            flex: s.ms, background: `oklch(${0.6 + (i % 3) * 0.08} 0.16 ${120 + i * 30})`,
            transition: 'flex .3s',
          }} />
        ))}
      </div>

      {/* Segments list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        {segs.map((s, i) => (
          <div key={s.id} style={{
            background: 'oklch(0.22 0.015 260)', borderRadius: 16, padding: '10px 12px',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <div style={{
              width: 26, height: 26, borderRadius: 13, background: 'oklch(0.3 0.015 260)',
              color: TC_COLOR.fgDim, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 12,
            }}>{i + 1}</div>
            <input value={s.label} onChange={(e) => patch(i, { label: e.target.value })}
              style={{
                flex: 1, background: 'transparent', border: 'none', color: TC_COLOR.fg,
                fontFamily: "'Space Grotesk', system-ui", fontSize: 15, fontWeight: 600,
                outline: 'none', padding: 0,
              }} />
            <button onClick={() => bumpMin(i, -1)} style={stepBtn()}>−</button>
            <div style={{
              minWidth: 50, textAlign: 'center',
              fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 15,
              color: TC_COLOR.fg, fontVariantNumeric: 'tabular-nums',
            }}>{tcFmt(s.ms)}</div>
            <button onClick={() => bumpMin(i, +1)} style={stepBtn()}>+</button>
            <button onClick={() => remove(i)} style={{
              border: 'none', background: 'transparent', color: TC_COLOR.fgDim,
              cursor: 'pointer', fontSize: 20, padding: '0 4px', lineHeight: 1,
            }}>×</button>
          </div>
        ))}
        <button onClick={addSeg} style={{
          border: `1.5px dashed oklch(0.4 0.015 260)`, background: 'transparent',
          color: TC_COLOR.fgDim, borderRadius: 16, padding: '12px 10px',
          fontFamily: "'Space Grotesk', system-ui", fontSize: 14, fontWeight: 600,
          cursor: 'pointer', letterSpacing: 0.5,
        }}>+ Add section</button>
      </div>

      <button onClick={() => { t.setSegments(segs); t.setTotalMs(totalMs); setTimeout(t.start, 0); }}
        style={{
          width: '100%', border: 'none', padding: '20px 24px', borderRadius: 32,
          background: accent, color: TC_COLOR.bg, fontSize: 20, fontWeight: 700,
          fontFamily: "'Space Grotesk', system-ui", cursor: 'pointer', letterSpacing: 0.3,
          boxShadow: `0 8px 24px ${accent}`, marginTop: 14,
        }}>
        Start ▸
      </button>
    </div>
  );
}

function stepBtn() {
  return {
    border: 'none', background: 'oklch(0.3 0.015 260)', color: TC_COLOR.fg,
    width: 26, height: 26, borderRadius: 13, cursor: 'pointer',
    fontSize: 16, fontWeight: 700, lineHeight: 1, fontFamily: 'inherit',
  };
}

// ─────────────────────────────────────────────────────────────
// Helpers to compute the "current section" slice of time
// ─────────────────────────────────────────────────────────────
function useSectionMath(t) {
  const seg = t.segments[t.currentSeg];
  const segStartMs = t.segments.slice(0, t.currentSeg).reduce((s, x) => s + x.ms, 0);
  const segEndMs = segStartMs + (seg ? seg.ms : 0);
  const segElapsed = Math.max(0, t.elapsedMs - segStartMs);
  const segRemaining = (seg ? seg.ms : 0) - segElapsed;
  const segRatio = seg && seg.ms > 0 ? Math.max(0, Math.min(1, segRemaining / seg.ms)) : 0;
  // per-section color uses the same thresholds as the overall
  const segStage = seg ? tcStage(segRemaining, seg.ms, t.thresholds) : 'green';
  const isSegOvertime = segRemaining <= 0 && t.currentSeg < t.segments.length; // only on last section does this mean talk-overtime
  return { seg, segStartMs, segEndMs, segElapsed, segRemaining, segRatio, segStage, isSegOvertime };
}

// ─────────────────────────────────────────────────────────────
// A1 · Inline Strip
// ─────────────────────────────────────────────────────────────
function VariantRingA1() {
  const t = useSpeakerTimer();
  if (t.phase === 'setup') return <RingSetupWithAgenda t={t} accent={TC_COLOR.green} title="Inline strip" />;
  return <RingA1Run t={t} />;
}

function RingA1Run({ t }) {
  const color = tcStageColor(t.stage);
  const overtime = t.isOvertime;
  const ratio = t.totalMs > 0 ? Math.max(0, Math.min(1, t.remainingMs / t.totalMs)) : 0;
  const sm = useSectionMath(t);
  const size = 300, stroke = 16, r = size / 2 - stroke;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - (overtime ? 1 : ratio));

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '60px 20px 28px', boxSizing: 'border-box',
      position: 'relative', overflow: 'hidden',
    }}>
      <style>{`@keyframes tc-pulse-a1 { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: t.phase === 'paused' ? TC_COLOR.fgDim : color, fontWeight: 700 }}>
          {t.phase === 'paused' ? '◼ Paused' : overtime ? 'Overtime' : t.stage}
        </div>
        <button onClick={t.reset} style={{ border: 'none', background: 'transparent', color: TC_COLOR.fgDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer' }}>Reset ↺</button>
      </div>

      {/* Section label above ring */}
      <div style={{ textAlign: 'center', marginTop: 8 }}>
        <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700 }}>
          Section {t.currentSeg + 1} of {t.segments.length}
        </div>
        <div style={{
          fontFamily: "'Space Grotesk', system-ui", fontSize: 22, fontWeight: 700,
          letterSpacing: -0.3, marginTop: 2,
        }}>{sm.seg ? sm.seg.label : '—'}</div>
      </div>

      {/* Ring */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'relative', width: size, height: size, animation: overtime ? 'tc-pulse-a1 1s ease-in-out infinite' : 'none' }}>
          <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
            <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={TC_COLOR.line} strokeWidth={stroke} />
            <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
              strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={dashOffset}
              style={{ transition: 'stroke .6s, stroke-dashoffset .3s linear' }} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{
              fontFamily: "'JetBrains Mono', monospace", fontSize: overtime ? 60 : 68, fontWeight: 700,
              letterSpacing: -3, lineHeight: 1, color, fontVariantNumeric: 'tabular-nums', transition: 'color .6s',
            }}>{tcFmt(t.remainingMs, { showSign: overtime })}</div>
            <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: TC_COLOR.fgDim, marginTop: 8, fontWeight: 600 }}>
              total remaining
            </div>
          </div>
        </div>
      </div>

      {/* Agenda strip */}
      <div style={{ marginTop: 6, marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
          {t.segments.map((s, i) => {
            const isCur = i === t.currentSeg;
            const done = i < t.currentSeg;
            const fill = done ? 1 : isCur ? Math.max(0, Math.min(1, sm.segElapsed / s.ms)) : 0;
            return (
              <button key={s.id} onClick={() => t.jumpToSegment(i)}
                style={{
                  flex: s.ms, height: 6, borderRadius: 3, border: 'none',
                  background: 'oklch(0.28 0.015 260)', padding: 0, overflow: 'hidden',
                  position: 'relative', cursor: 'pointer',
                }}>
                <div style={{
                  position: 'absolute', inset: 0, width: `${fill * 100}%`,
                  background: isCur ? color : TC_COLOR.fgDim, transition: 'width .4s linear, background .3s',
                }} />
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between',
          fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: TC_COLOR.fgDim,
          fontVariantNumeric: 'tabular-nums',
        }}>
          <span>Section {tcFmt(sm.segRemaining)} left</span>
          <span>Elapsed {tcFmt(t.elapsedMs)}</span>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center' }}>
        <button onClick={() => t.jumpToSegment(Math.max(0, t.currentSeg - 1))} style={navBtn()}>←</button>
        <button onClick={t.phase === 'running' ? t.pause : t.resume}
          style={{
            border: 'none', borderRadius: 44,
            background: t.phase === 'running' ? 'oklch(0.28 0.015 260)' : color,
            color: t.phase === 'running' ? TC_COLOR.fg : TC_COLOR.bg,
            width: 84, height: 84, cursor: 'pointer', fontSize: 28,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: t.phase === 'running' ? 'none' : `0 8px 24px ${color}`,
            transition: 'background .3s, color .3s',
          }}>{t.phase === 'running' ? '❙❙' : '▶'}</button>
        <button onClick={() => t.jumpToSegment(Math.min(t.segments.length - 1, t.currentSeg + 1))} style={navBtn()}>→</button>
      </div>
    </div>
  );
}

function navBtn() {
  return {
    border: 'none', background: 'oklch(0.24 0.015 260)', color: TC_COLOR.fg,
    width: 56, height: 56, borderRadius: 28, cursor: 'pointer', fontSize: 20, fontWeight: 700,
    fontFamily: "'Space Grotesk', system-ui",
  };
}

// ─────────────────────────────────────────────────────────────
// A2 · Dual Ring — outer = overall, inner = section
// ─────────────────────────────────────────────────────────────
function VariantRingA2() {
  const t = useSpeakerTimer();
  if (t.phase === 'setup') return <RingSetupWithAgenda t={t} accent={TC_COLOR.green} title="Dual ring" />;
  return <RingA2Run t={t} />;
}

function RingA2Run({ t }) {
  const color = tcStageColor(t.stage);
  const overtime = t.isOvertime;
  const ratio = t.totalMs > 0 ? Math.max(0, Math.min(1, t.remainingMs / t.totalMs)) : 0;
  const sm = useSectionMath(t);
  const segColor = tcStageColor(sm.segStage);

  const size = 320;
  const outerStroke = 14, innerStroke = 18;
  const outerR = size / 2 - outerStroke;
  const innerR = outerR - outerStroke - 16;
  const outerCirc = 2 * Math.PI * outerR;
  const innerCirc = 2 * Math.PI * innerR;
  const outerOffset = outerCirc * (1 - (overtime ? 1 : ratio));
  const innerOffset = innerCirc * (1 - (sm.segRemaining <= 0 ? 1 : sm.segRatio));

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '60px 20px 28px', boxSizing: 'border-box',
      position: 'relative', overflow: 'hidden',
    }}>
      <style>{`@keyframes tc-pulse-a2 { 0%,100%{opacity:1} 50%{opacity:.55} }`}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: t.phase === 'paused' ? TC_COLOR.fgDim : color, fontWeight: 700 }}>
          {t.phase === 'paused' ? '◼ Paused' : overtime ? 'Overtime' : 'Running'}
        </div>
        <button onClick={t.reset} style={{ border: 'none', background: 'transparent', color: TC_COLOR.fgDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer' }}>Reset ↺</button>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'relative', width: size, height: size,
          animation: (overtime || sm.segRemaining <= 0) ? 'tc-pulse-a2 1s ease-in-out infinite' : 'none',
        }}>
          <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
            {/* outer (overall) — faint */}
            <circle cx={size/2} cy={size/2} r={outerR} fill="none" stroke={TC_COLOR.line} strokeWidth={outerStroke} />
            <circle cx={size/2} cy={size/2} r={outerR} fill="none" stroke={color} strokeWidth={outerStroke}
              strokeLinecap="round" strokeDasharray={outerCirc} strokeDashoffset={outerOffset}
              opacity={0.55}
              style={{ transition: 'stroke .6s, stroke-dashoffset .3s linear' }} />

            {/* inner (section) — bold */}
            <circle cx={size/2} cy={size/2} r={innerR} fill="none" stroke={TC_COLOR.line} strokeWidth={innerStroke} />
            <circle cx={size/2} cy={size/2} r={innerR} fill="none" stroke={segColor} strokeWidth={innerStroke}
              strokeLinecap="round" strokeDasharray={innerCirc} strokeDashoffset={innerOffset}
              style={{ transition: 'stroke .6s, stroke-dashoffset .3s linear' }} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: TC_COLOR.fgDim, marginBottom: 4, fontWeight: 600 }}>Section</div>
            <div style={{
              fontFamily: "'JetBrains Mono', monospace", fontSize: 58, fontWeight: 700,
              letterSpacing: -2, lineHeight: 1, color: segColor, fontVariantNumeric: 'tabular-nums',
              transition: 'color .6s',
            }}>{tcFmt(sm.segRemaining, { showSign: sm.segRemaining < 0 })}</div>
            <div style={{
              fontFamily: "'Space Grotesk', system-ui", fontSize: 15, fontWeight: 600,
              color: TC_COLOR.fg, marginTop: 8, maxWidth: innerR * 1.6, textAlign: 'center',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{sm.seg ? sm.seg.label : '—'}</div>
            <div style={{
              marginTop: 14, paddingTop: 10, borderTop: `1px solid ${TC_COLOR.line}`,
              display: 'flex', gap: 10, alignItems: 'baseline', fontFamily: "'JetBrains Mono', monospace",
              fontVariantNumeric: 'tabular-nums',
            }}>
              <span style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: TC_COLOR.fgDim }}>Total</span>
              <span style={{ fontSize: 20, fontWeight: 700, color: color }}>{tcFmt(t.remainingMs, { showSign: overtime })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section dots */}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 8, marginBottom: 16 }}>
        {t.segments.map((s, i) => (
          <button key={s.id} onClick={() => t.jumpToSegment(i)} style={{
            border: 'none', cursor: 'pointer', padding: 0,
            width: i === t.currentSeg ? 24 : 8, height: 8, borderRadius: 4,
            background: i <= t.currentSeg ? TC_COLOR.fg : 'oklch(0.3 0.015 260)',
            transition: 'width .3s, background .3s',
          }} />
        ))}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center' }}>
        <button onClick={() => t.jumpToSegment(Math.max(0, t.currentSeg - 1))} style={navBtn()}>←</button>
        <button onClick={t.phase === 'running' ? t.pause : t.resume}
          style={{
            border: 'none', borderRadius: 44,
            background: t.phase === 'running' ? 'oklch(0.28 0.015 260)' : color,
            color: t.phase === 'running' ? TC_COLOR.fg : TC_COLOR.bg,
            width: 84, height: 84, cursor: 'pointer', fontSize: 28,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: t.phase === 'running' ? 'none' : `0 8px 24px ${color}`,
            transition: 'background .3s, color .3s',
          }}>{t.phase === 'running' ? '❙❙' : '▶'}</button>
        <button onClick={() => t.jumpToSegment(Math.min(t.segments.length - 1, t.currentSeg + 1))} style={navBtn()}>→</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// A3 · Agenda Rail — ring up top, full agenda list below
// ─────────────────────────────────────────────────────────────
function VariantRingA3() {
  const t = useSpeakerTimer();
  if (t.phase === 'setup') return <RingSetupWithAgenda t={t} accent={TC_COLOR.green} title="Agenda rail" />;
  return <RingA3Run t={t} />;
}

function RingA3Run({ t }) {
  const color = tcStageColor(t.stage);
  const overtime = t.isOvertime;
  const sm = useSectionMath(t);
  const segColor = tcStageColor(sm.segStage);
  const segRatioFill = sm.seg && sm.seg.ms > 0 ? Math.max(0, Math.min(1, sm.segRatio)) : 0;

  const size = 200, stroke = 12, r = size / 2 - stroke;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - (sm.segRemaining <= 0 ? 1 : segRatioFill));

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '58px 20px 24px', boxSizing: 'border-box',
      position: 'relative', overflow: 'hidden',
    }}>
      <style>{`@keyframes tc-pulse-a3 { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 10, letterSpacing: 2.5, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700 }}>
          Total <span style={{ fontFamily: "'JetBrains Mono', monospace", color, marginLeft: 6 }}>{tcFmt(t.remainingMs, { showSign: overtime })}</span>
        </div>
        <button onClick={t.reset} style={{ border: 'none', background: 'transparent', color: TC_COLOR.fgDim, fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer' }}>Reset ↺</button>
      </div>

      {/* Compact ring showing SECTION time */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14 }}>
        <div style={{ position: 'relative', width: size, height: size, flexShrink: 0,
          animation: (overtime || sm.segRemaining <= 0) ? 'tc-pulse-a3 1s ease-in-out infinite' : 'none',
        }}>
          <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
            <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={TC_COLOR.line} strokeWidth={stroke} />
            <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={segColor} strokeWidth={stroke}
              strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={dashOffset}
              style={{ transition: 'stroke .6s, stroke-dashoffset .3s linear' }} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{
              fontFamily: "'JetBrains Mono', monospace", fontSize: 38, fontWeight: 700,
              letterSpacing: -1.5, lineHeight: 1, color: segColor, fontVariantNumeric: 'tabular-nums',
              transition: 'color .6s',
            }}>{tcFmt(sm.segRemaining, { showSign: sm.segRemaining < 0 })}</div>
            <div style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: TC_COLOR.fgDim, marginTop: 4, fontWeight: 700 }}>
              this section
            </div>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700 }}>Now</div>
          <div style={{
            fontFamily: "'Space Grotesk', system-ui", fontSize: 22, fontWeight: 700,
            letterSpacing: -0.3, lineHeight: 1.1, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis',
          }}>{sm.seg ? sm.seg.label : '—'}</div>
          {t.segments[t.currentSeg + 1] && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700 }}>Next</div>
              <div style={{
                fontFamily: "'Space Grotesk', system-ui", fontSize: 15, fontWeight: 600,
                color: TC_COLOR.fgDim, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{t.segments[t.currentSeg + 1].label}</div>
            </div>
          )}
        </div>
      </div>

      {/* Agenda list */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
        {t.segments.map((s, i) => {
          const isCur = i === t.currentSeg;
          const done = i < t.currentSeg;
          return (
            <button key={s.id} onClick={() => t.jumpToSegment(i)}
              style={{
                border: 'none', textAlign: 'left', cursor: 'pointer',
                background: isCur ? `oklch(0.28 0.015 260)` : 'transparent',
                borderRadius: 12, padding: '10px 12px',
                display: 'flex', alignItems: 'center', gap: 10,
                color: done ? TC_COLOR.fgDim : TC_COLOR.fg,
                borderLeft: isCur ? `3px solid ${segColor}` : '3px solid transparent',
                transition: 'background .2s, border-color .3s',
              }}>
              <div style={{
                width: 22, height: 22, borderRadius: 11,
                background: done ? TC_COLOR.fg : isCur ? segColor : 'oklch(0.3 0.015 260)',
                color: done || isCur ? TC_COLOR.bg : TC_COLOR.fgDim,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 11,
                flexShrink: 0,
              }}>{done ? '✓' : i + 1}</div>
              <div style={{
                flex: 1, fontFamily: "'Space Grotesk', system-ui", fontSize: 15,
                fontWeight: isCur ? 700 : 500, letterSpacing: -0.2,
                textDecoration: done ? 'line-through' : 'none',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{s.label}</div>
              <div style={{
                fontFamily: "'JetBrains Mono', monospace", fontSize: 14, fontWeight: 700,
                color: isCur ? segColor : TC_COLOR.fgDim, fontVariantNumeric: 'tabular-nums',
              }}>{isCur ? tcFmt(sm.segRemaining, { showSign: sm.segRemaining < 0 }) : tcFmt(s.ms)}</div>
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center' }}>
        <button onClick={() => t.jumpToSegment(Math.max(0, t.currentSeg - 1))} style={navBtn()}>←</button>
        <button onClick={t.phase === 'running' ? t.pause : t.resume}
          style={{
            border: 'none', borderRadius: 40,
            background: t.phase === 'running' ? 'oklch(0.28 0.015 260)' : color,
            color: t.phase === 'running' ? TC_COLOR.fg : TC_COLOR.bg,
            width: 76, height: 76, cursor: 'pointer', fontSize: 26,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: t.phase === 'running' ? 'none' : `0 6px 20px ${color}`,
            transition: 'background .3s, color .3s',
          }}>{t.phase === 'running' ? '❙❙' : '▶'}</button>
        <button onClick={() => t.jumpToSegment(Math.min(t.segments.length - 1, t.currentSeg + 1))} style={navBtn()}>→</button>
      </div>
    </div>
  );
}

Object.assign(window, { VariantRingA1, VariantRingA2, VariantRingA3 });
