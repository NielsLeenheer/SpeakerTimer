// variant-final.jsx — Final combined design.
//
// Core principle: TOTAL TIME IS THE SOURCE OF TRUTH.
// The agenda is a plan you measure yourself against.
// - Total counts down to the fixed end regardless of agenda progress.
// - Agenda items have planned durations. Speaker taps to check items off.
// - Pace feedback: compare ACTUAL elapsed-at-checkoff vs PLANNED elapsed-at-checkoff.
//   If ahead → green "you have time"; behind → orange/red "hurry up".
// - Agenda never mutates total. Total never mutates when agenda changes.

function VariantFinal({ tweaks = {} }) {
  const T = {
    paceSensitivity: 60, // seconds at which the needle hits the edge. default: 60s = full tilt
    showPaceGauge: true,
    pauseSize: 56,       // small pause
    nextSize: 88,        // big next
    ...tweaks,
  };
  const t = useSpeakerTimer();
  const [screen, setScreen] = React.useState('time');           // 'time' | 'agenda'
  // Per-run agenda checkoff state: { [segId]: elapsedMsAtCheckoff }
  const [checkoffs, setCheckoffs] = React.useState({});

  const resetAll = () => { t.reset(); setCheckoffs({}); setScreen('time'); };

  if (t.phase === 'setup') {
    if (screen === 'agenda') return <FinalSetupAgenda t={t} onBack={() => setScreen('time')} />;
    return <FinalSetupTime t={t} onAgenda={() => setScreen('agenda')} />;
  }
  return <FinalRun t={t} T={T} checkoffs={checkoffs} setCheckoffs={setCheckoffs} onReset={resetAll} />;
}

// ─────────────────────────────────────────────────────────────
// Screen 1 — Time (simple dial, as original A)
// ─────────────────────────────────────────────────────────────
function FinalSetupTime({ t, onAgenda }) {
  const [minutes, setMinutes] = React.useState(Math.max(1, Math.round(t.totalMs / 60000)));
  const hasAgenda = t.segments.length > 0;
  const plannedMin = hasAgenda ? Math.round(t.segments.reduce((s, x) => s + x.ms, 0) / 60000) : 0;

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '70px 24px 30px', boxSizing: 'border-box',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div style={{ fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 600 }}>
          Set your talk
        </div>
        <div style={{ fontFamily: "'Space Grotesk', system-ui", fontSize: 26, fontWeight: 700, marginTop: 6, letterSpacing: -0.5 }}>
          How long you got?
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
        <TCDial minutes={minutes} onChange={setMinutes} min={1} max={90} accent={TC_COLOR.green} size={300} />
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 14 }}>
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

      <button onClick={onAgenda}
        style={{
          width: '100%', border: `1.5px solid oklch(0.32 0.015 260)`, background: 'transparent',
          color: TC_COLOR.fg, padding: '14px 18px', borderRadius: 18, marginBottom: 10,
          fontFamily: "'Space Grotesk', system-ui", fontSize: 15, fontWeight: 600,
          cursor: 'pointer', letterSpacing: 0.2,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
        }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            width: 26, height: 26, borderRadius: 13, background: 'oklch(0.28 0.015 260)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 700,
          }}>≡</span>
          {hasAgenda ? `Agenda · ${t.segments.length} sections` : 'Add an agenda'}
        </span>
        <span style={{
          fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: TC_COLOR.fgDim,
          fontVariantNumeric: 'tabular-nums',
        }}>
          {hasAgenda ? `${plannedMin}m plan →` : 'optional →'}
        </span>
      </button>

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

// ─────────────────────────────────────────────────────────────
// Screen 2 — Agenda editor (optional — does NOT mutate totalMs)
// ─────────────────────────────────────────────────────────────
function FinalSetupAgenda({ t, onBack }) {
  const [segs, setSegs] = React.useState(t.segments.length ? t.segments : [
    { id: 's1', label: 'Intro',       ms: 2 * 60000 },
    { id: 's2', label: 'Main point',  ms: 6 * 60000 },
    { id: 's3', label: 'Demo',        ms: 5 * 60000 },
    { id: 's4', label: 'Q & A',       ms: 2 * 60000 },
  ]);
  const totalPlannedMs = segs.reduce((s, x) => s + x.ms, 0);
  const plannedMin = Math.round(totalPlannedMs / 60000);
  const talkMin = Math.round(t.totalMs / 60000);
  const diff = plannedMin - talkMin;  // +: agenda exceeds talk; -: agenda shorter

  // Auto-grow the talk total to fit the agenda (never shrink — if they planned
  // less than the talk length, the leftover is buffer for the speaker).
  React.useEffect(() => {
    if (totalPlannedMs > t.totalMs) t.setTotalMs(totalPlannedMs);
  }, [totalPlannedMs]);

  const addSeg = () => setSegs([...segs, { id: 'seg' + Date.now(), label: 'New section', ms: 2 * 60000 }]);
  const patch = (i, p) => setSegs(segs.map((s, j) => j === i ? { ...s, ...p } : s));
  const remove = (i) => setSegs(segs.filter((_, j) => j !== i));
  const bump = (i, d) => patch(i, { ms: Math.max(30000, segs[i].ms + d * 60000) });

  const save = () => {
    t.setSegments(segs);
    if (totalPlannedMs > t.totalMs) t.setTotalMs(totalPlannedMs);
    onBack();
  };
  const clear = () => { t.setSegments([]); onBack(); };

  const warn = diff > 0;   // over-planned
  const soft = diff < 0;   // under-planned (leaves buffer)

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '62px 22px 24px', boxSizing: 'border-box',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <button onClick={onBack} style={{
          border: 'none', background: 'oklch(0.24 0.015 260)', color: TC_COLOR.fg,
          width: 36, height: 36, borderRadius: 18, cursor: 'pointer', fontSize: 18, fontWeight: 700,
          fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>←</button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: TC_COLOR.fgDim, fontWeight: 700 }}>
            Agenda
          </div>
          <div style={{ fontFamily: "'Space Grotesk', system-ui", fontSize: 22, fontWeight: 700, letterSpacing: -0.4 }}>
            Plan your sections
          </div>
        </div>
        <div style={{
          fontFamily: "'JetBrains Mono', monospace", fontSize: 20, fontWeight: 700,
          color: warn ? TC_COLOR.orange : TC_COLOR.fg, fontVariantNumeric: 'tabular-nums',
        }}>{plannedMin}
          <span style={{ fontSize: 12, color: TC_COLOR.fgDim, marginLeft: 3, letterSpacing: 1 }}>/ {talkMin}m</span>
        </div>
      </div>

      {/* Distribution bar overlaying the talk length */}
      <div style={{ marginBottom: 14 }}>
        <div style={{
          position: 'relative',
          height: 10, borderRadius: 5, overflow: 'hidden',
          background: 'oklch(0.22 0.015 260)',
        }}>
          {/* The planned sections */}
          <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 2 }}>
            {segs.map((s, i) => (
              <div key={s.id} style={{
                flex: s.ms,
                background: `oklch(${0.62 + (i % 3) * 0.08} 0.16 ${120 + i * 30})`,
                transition: 'flex .3s',
              }} />
            ))}
          </div>
          {/* Talk-length mark */}
          {totalPlannedMs > 0 && (
            <div style={{
              position: 'absolute', top: -3, bottom: -3,
              left: `${Math.min(100, (t.totalMs / Math.max(totalPlannedMs, t.totalMs)) * 100)}%`,
              width: 2, background: TC_COLOR.fg, borderRadius: 1,
            }} />
          )}
        </div>
      </div>

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, overflowY: 'auto' }}>
        {segs.map((s, i) => (
          <div key={s.id} style={{
            background: 'oklch(0.22 0.015 260)', borderRadius: 16, padding: '10px 12px',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <div style={{
              width: 26, height: 26, borderRadius: 13, background: 'oklch(0.3 0.015 260)',
              color: TC_COLOR.fgDim, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 12,
              flexShrink: 0,
            }}>{i + 1}</div>
            <input value={s.label} onChange={(e) => patch(i, { label: e.target.value })}
              style={{
                flex: 1, minWidth: 0, background: 'transparent', border: 'none', color: TC_COLOR.fg,
                fontFamily: "'Space Grotesk', system-ui", fontSize: 15, fontWeight: 600,
                outline: 'none', padding: 0,
              }} />
            <button onClick={() => bump(i, -1)} style={stepBtnFinal()}>−</button>
            <div style={{
              minWidth: 48, textAlign: 'center',
              fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 15,
              color: TC_COLOR.fg, fontVariantNumeric: 'tabular-nums',
            }}>{tcFmt(s.ms)}</div>
            <button onClick={() => bump(i, +1)} style={stepBtnFinal()}>+</button>
            <button onClick={() => remove(i)} style={{
              border: 'none', background: 'transparent', color: TC_COLOR.fgDim,
              cursor: 'pointer', fontSize: 20, padding: '0 2px', lineHeight: 1,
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

      {/* Diff hint (informational — never changes total) */}
      {(warn || soft) && (
        <div style={{
          marginTop: 12, padding: '10px 12px', borderRadius: 12,
          background: warn ? 'oklch(0.26 0.03 55 / 0.4)' : 'oklch(0.26 0.015 260 / 0.5)',
          border: `1px solid ${warn ? 'oklch(0.45 0.12 55 / 0.5)' : 'oklch(0.32 0.015 260)'}`,
          display: 'flex', alignItems: 'center', gap: 10,
          fontSize: 12, color: TC_COLOR.fgDim, lineHeight: 1.45,
        }}>
          <span style={{ color: warn ? TC_COLOR.yellow : TC_COLOR.fgDim, fontSize: 14 }}>{warn ? '≈' : 'ⓘ'}</span>
          <span>
            {warn
              ? <>Agenda is <b style={{ color: TC_COLOR.yellow }}>{diff} min longer</b> than the talk length. Total grew to <b style={{ color: TC_COLOR.fg }}>{plannedMin} min</b> to fit.</>
              : <>You've left <b style={{ color: TC_COLOR.fg }}>{Math.abs(diff)} min</b> of buffer. Total stays at <b style={{ color: TC_COLOR.fg }}>{talkMin} min</b>.</>}
          </span>
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        {t.segments.length > 0 && (
          <button onClick={clear} style={{
            border: 'none', padding: '16px 18px', borderRadius: 24,
            background: 'oklch(0.24 0.015 260)', color: TC_COLOR.fgDim,
            fontFamily: "'Space Grotesk', system-ui", fontSize: 14, fontWeight: 600,
            cursor: 'pointer',
          }}>Clear</button>
        )}
        <button onClick={save} style={{
          flex: 1, border: 'none', padding: '18px 24px', borderRadius: 24,
          background: TC_COLOR.fg, color: TC_COLOR.bg, fontSize: 17, fontWeight: 700,
          fontFamily: "'Space Grotesk', system-ui", cursor: 'pointer', letterSpacing: 0.2,
        }}>Save agenda</button>
      </div>
    </div>
  );
}

function stepBtnFinal() {
  return {
    border: 'none', background: 'oklch(0.3 0.015 260)', color: TC_COLOR.fg,
    width: 26, height: 26, borderRadius: 13, cursor: 'pointer',
    fontSize: 16, fontWeight: 700, lineHeight: 1, fontFamily: 'inherit',
    flexShrink: 0,
  };
}

// ─────────────────────────────────────────────────────────────
// Screen 3 — Running view
// - Big ring = TOTAL time remaining (authoritative, unaffected by agenda)
// - Agenda list below = plan vs actual pace
// ─────────────────────────────────────────────────────────────
function FinalRun({ t, T, checkoffs, setCheckoffs, onReset }) {
  const listRef = React.useRef(null);
  const activeRef = React.useRef(null);

  // When the active item changes, scroll checked items off the top.
  React.useEffect(() => {
    const list = listRef.current, item = activeRef.current;
    if (!list || !item) return;
    const top = item.offsetTop - 4;
    if (Math.abs(list.scrollTop - top) > 2) {
      list.scrollTo({ top, behavior: 'smooth' });
    }
  });
  const color = tcStageColor(t.stage);
  const overtime = t.isOvertime;
  const hasAgenda = t.segments.length > 0;

  // Find the "active" agenda item = first unchecked (if any)
  const activeIdx = hasAgenda
    ? t.segments.findIndex((s) => checkoffs[s.id] == null)
    : -1;
  const allDone = hasAgenda && activeIdx === -1;

  // Planned elapsed at the START of each segment
  const plannedStarts = React.useMemo(() => {
    const out = []; let acc = 0;
    for (const s of t.segments) { out.push(acc); acc += s.ms; }
    return out;
  }, [t.segments]);

  // Pace: how far ahead (+) or behind (-) we are vs the plan, right now
  // = plannedElapsedForActiveItem - actualElapsed
  // Positive number → you have extra time (ahead of schedule)
  // Negative number → you're running late (behind)
  let paceMs = 0;
  if (hasAgenda && !allDone) {
    // Planned elapsed by the moment we SHOULD have finished all items already checked
    // Actual elapsed at those moments = checkoffs values; we compare cumulatively using the
    // most recent checkpoint: if 2 items checked, planned = plannedStarts[2], actual = checkoffs for item 1.
    const checkedCount = t.segments.filter((s) => checkoffs[s.id] != null).length;
    if (checkedCount > 0) {
      const plannedByNow = plannedStarts[checkedCount]; // should have finished #checkedCount items
      const actualByNow  = checkoffs[t.segments[checkedCount - 1].id];
      paceMs = plannedByNow - actualByNow;
    }
  }
  const paceLabel = paceMs === 0 ? 'On pace'
    : paceMs > 0 ? `${tcFmt(paceMs)} ahead`
    : `${tcFmt(-paceMs)} behind`;
  const paceColor = paceMs >= 45_000 ? TC_COLOR.green
    : paceMs <= -60_000 ? TC_COLOR.red
    : paceMs <= -20_000 ? TC_COLOR.orange
    : TC_COLOR.fg;

  // Ring math (overall)
  const size = hasAgenda ? 240 : 340;
  const stroke = hasAgenda ? 14 : 18;
  const r = size / 2 - stroke;
  const circumference = 2 * Math.PI * r;
  const ratio = t.totalMs > 0 ? Math.max(0, Math.min(1, t.remainingMs / t.totalMs)) : 0;
  const dashOffset = circumference * (1 - (overtime ? 1 : ratio));

  const checkItem = (i) => {
    const s = t.segments[i];
    if (!s) return;
    setCheckoffs((prev) => {
      if (prev[s.id] != null) {
        const { [s.id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [s.id]: t.elapsedMs };
    });
  };

  return (
    <div style={{
      height: '100%', background: TC_COLOR.bg, color: TC_COLOR.fg,
      display: 'flex', flexDirection: 'column', padding: '58px 20px 24px', boxSizing: 'border-box',
      position: 'relative', overflow: 'hidden',
    }}>
      <style>{`@keyframes tc-pulse-f { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>

      {/* Top row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div style={{
          fontSize: 11, letterSpacing: 3, textTransform: 'uppercase',
          color: t.phase === 'paused' ? TC_COLOR.fgDim : color, fontWeight: 700,
        }}>
          {t.phase === 'paused' ? '◼ Paused' : overtime ? 'Overtime' : t.stage}
        </div>
        <button onClick={onReset} style={{
          border: 'none', background: 'transparent', color: TC_COLOR.fgDim,
          fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer',
        }}>Reset ↺</button>
      </div>

      {/* Big ring — TOTAL countdown */}
      <div style={{
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        marginTop: hasAgenda ? 4 : 0, marginBottom: hasAgenda ? 8 : 0,
        flex: hasAgenda ? 'none' : 1,
      }}>
        <div style={{
          position: 'relative', width: size, height: size,
          animation: overtime ? 'tc-pulse-f 1s ease-in-out infinite' : 'none',
        }}>
          <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
            <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={TC_COLOR.line} strokeWidth={stroke} />
            <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
              strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset}
              style={{ transition: 'stroke .6s, stroke-dashoffset .3s linear' }} />
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: hasAgenda ? 50 : (overtime ? 68 : 76), fontWeight: 700,
              letterSpacing: hasAgenda ? -2 : -3, lineHeight: 1,
              color, fontVariantNumeric: 'tabular-nums', transition: 'color .6s',
            }}>{tcFmt(t.remainingMs, { showSign: overtime })}</div>
            <div style={{
              fontSize: 10, letterSpacing: 2, textTransform: 'uppercase',
              color: TC_COLOR.fgDim, marginTop: 6, fontWeight: 700,
            }}>total remaining</div>
          </div>
        </div>
      </div>

      {/* Elapsed / target (no agenda) */}
      {!hasAgenda && (
        <div style={{
          display: 'flex', justifyContent: 'space-between', padding: '0 16px', marginBottom: 22,
          fontFamily: "'JetBrains Mono', monospace", fontSize: 14,
          color: TC_COLOR.fgDim, fontVariantNumeric: 'tabular-nums',
        }}>
          <div><span style={{ letterSpacing: 2, textTransform: 'uppercase', fontSize: 10, marginRight: 8 }}>Elapsed</span>{tcFmt(t.elapsedMs)}</div>
          <div><span style={{ letterSpacing: 2, textTransform: 'uppercase', fontSize: 10, marginRight: 8 }}>Target</span>{tcFmt(t.totalMs)}</div>
        </div>
      )}

      {/* Pace gauge — needle tilts left (slow) / right (fast) */}
      {hasAgenda && !allDone && T.showPaceGauge && (
        <PaceGauge paceMs={paceMs} sensitivityMs={T.paceSensitivity * 1000} />
      )}

      {/* Agenda list — tap to check off */}
      {hasAgenda && (
        <div style={{
          flex: 1, minHeight: 0, position: 'relative', marginBottom: 12,
        }}>
          <div ref={listRef} style={{
            position: 'absolute', inset: 0,
            overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4,
            paddingRight: 4,
            paddingBottom: T.nextSize + 40, // clear space for the absolute Next button
            scrollbarWidth: 'none',
          }}>
          {t.segments.map((s, i) => {
            const done = checkoffs[s.id] != null;
            const isActive = i === activeIdx;
            const plannedAt = plannedStarts[i] + s.ms; // planned elapsed when finished
            let perSectionPace = null; // +ahead / -behind
            if (done) perSectionPace = plannedAt - checkoffs[s.id];

            // Live tracking for the active item:
            // The section's clock starts the moment you ENTER the item, not when
            // the plan said it should start. For item 0 that's t=0 (talk start);
            // for later items it's when the previous item was checked off.
            // If we have no checkoff for the previous item (rare, e.g. the very first
            // instant of the talk), fall back to now so the bar starts empty.
            let liveRatio = 0;        // fill fraction — clamped to 1, overtime shown via color
            let liveBarColor = TC_COLOR.green;
            let liveDelta = 0;        // + = under budget (time remaining in section), − = over
            let liveOvertime = false;
            let liveSectionStart = 0;
            if (isActive) {
              if (i === 0) {
                liveSectionStart = 0;
              } else if (checkoffs[t.segments[i - 1].id] != null) {
                liveSectionStart = checkoffs[t.segments[i - 1].id];
              } else {
                liveSectionStart = t.elapsedMs;
              }
              const elapsedInSec = Math.max(0, t.elapsedMs - liveSectionStart);
              liveRatio = s.ms > 0 ? Math.min(1, elapsedInSec / s.ms) : 0;
              liveDelta = s.ms - elapsedInSec;
              liveOvertime = elapsedInSec > s.ms;
              const pct = s.ms > 0 ? elapsedInSec / s.ms : 0;
              if (pct >= 1.3)       liveBarColor = TC_COLOR.red;
              else if (pct >= 1.0)  liveBarColor = TC_COLOR.orange;
              else if (pct >= 0.85) liveBarColor = TC_COLOR.yellow;
              else                  liveBarColor = TC_COLOR.green;
            }

            return (
              <button key={s.id} ref={isActive ? activeRef : null} onClick={() => checkItem(i)}
                style={{
                  border: 'none', textAlign: 'left', cursor: 'pointer',
                  background: isActive ? 'oklch(0.26 0.015 260)' : 'transparent',
                  borderRadius: 12, padding: isActive ? '10px 12px 14px' : '10px 12px',
                  display: 'flex', flexDirection: 'column', gap: 6,
                  color: done ? TC_COLOR.fgDim : TC_COLOR.fg,
                  transition: 'background .2s',
                  fontFamily: 'inherit',
                  opacity: done ? 0.7 : 1,
                  position: 'relative',
                  animation: isActive && liveOvertime && t.phase === 'running' ? 'tc-pulse-f 1.4s ease-in-out infinite' : 'none',
                }}>
                {/* Row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
                  {/* Checkbox */}
                  <div style={{
                    width: 24, height: 24, borderRadius: 6,
                    background: done ? TC_COLOR.green : 'transparent',
                    border: done ? 'none' : `2px solid ${isActive ? liveBarColor : 'oklch(0.35 0.015 260)'}`,
                    color: TC_COLOR.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: 14, flexShrink: 0,
                    transition: 'background .25s, border-color .3s',
                  }}>{done ? '✓' : ''}</div>

                  {/* Label */}
                  <div style={{
                    flex: 1, minWidth: 0,
                    fontFamily: "'Space Grotesk', system-ui", fontSize: 15,
                    fontWeight: isActive ? 700 : 500, letterSpacing: -0.2,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>{s.label}</div>

                  {/* Right-hand stat */}
                  <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
                    fontFamily: "'JetBrains Mono', monospace", fontVariantNumeric: 'tabular-nums',
                    minWidth: 72,
                  }}>
                    <div style={{
                      fontSize: 13, fontWeight: 700,
                      color: done
                        ? (perSectionPace >= 0 ? TC_COLOR.green : TC_COLOR.orange)
                        : isActive ? liveBarColor : TC_COLOR.fgDim,
                      transition: 'color .3s',
                    }}>
                      {done
                        ? (perSectionPace === 0
                            ? 'on time'
                            : (perSectionPace > 0
                                ? `+${tcFmt(perSectionPace)}`
                                : `−${tcFmt(-perSectionPace)}`))
                        : isActive
                          ? (liveOvertime ? `−${tcFmt(-liveDelta)}` : tcFmt(liveDelta))
                          : tcFmt(s.ms)}
                    </div>
                    <div style={{ fontSize: 9, color: TC_COLOR.fgDim, letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 1 }}>
                      {done
                        ? (perSectionPace >= 0 ? 'ahead' : 'behind')
                        : isActive
                          ? (liveOvertime ? 'over' : 'left')
                          : 'planned'}
                    </div>
                  </div>
                </div>

                {/* Live progress bar at the bottom — only for the active item */}
                {isActive && (
                  <div style={{
                    height: 4, width: '100%', borderRadius: 2,
                    background: 'oklch(0.3 0.015 260)',
                    overflow: 'hidden', position: 'relative',
                    marginTop: 2,
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${liveRatio * 100}%`,
                      background: liveBarColor,
                      borderRadius: 2,
                      transition: 'width .3s linear, background .5s',
                    }} />
                  </div>
                )}
              </button>
            );
          })}
          </div>
          {/* Fade-out overlay at the bottom of the scrollable area */}
          <div style={{
            position: 'absolute', left: 0, right: 0, bottom: 0,
            height: T.nextSize + 60, pointerEvents: 'none',
            background: `linear-gradient(to bottom, oklch(0.16 0.012 260 / 0) 0%, oklch(0.16 0.012 260 / 0.85) 55%, oklch(0.16 0.012 260) 100%)`,
          }} />
        </div>
      )}

      {/* Controls — Next button centred; Previous on the left, Pause on the right */}
      {hasAgenda && (
        <div style={{
          position: 'absolute', left: 0, right: 0, bottom: 24,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none',
        }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {/* Previous — undo the last checkoff */}
            <button
              onClick={() => {
                // Find the most recently checked item and uncheck it
                const checked = t.segments.filter((s) => checkoffs[s.id] != null);
                if (!checked.length) return;
                // Last-checked = highest index among checked ones
                let lastIdx = -1;
                t.segments.forEach((s, i) => { if (checkoffs[s.id] != null) lastIdx = i; });
                if (lastIdx >= 0) checkItem(lastIdx);
              }}
              disabled={!t.segments.some((s) => checkoffs[s.id] != null)}
              aria-label="Previous section"
              style={{
                position: 'absolute',
                right: T.nextSize / 2 + 64,
                top: '50%', transform: 'translateY(-50%)',
                border: 'none', borderRadius: T.pauseSize / 2,
                background: 'oklch(0.28 0.015 260)',
                color: TC_COLOR.fg,
                width: T.pauseSize, height: T.pauseSize,
                cursor: t.segments.some((s) => checkoffs[s.id] != null) ? 'pointer' : 'default',
                fontSize: T.pauseSize * 0.42, fontWeight: 700, lineHeight: 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                opacity: t.segments.some((s) => checkoffs[s.id] != null) ? 1 : 0.35,
                transition: 'opacity .3s',
                pointerEvents: 'auto',
              }}>←</button>

            {/* Next — big centred */}
            <button
              onClick={() => checkItem(activeIdx)}
              disabled={activeIdx === -1}
              aria-label="Next section"
              style={{
                border: 'none', borderRadius: '50%',
                background: activeIdx === -1 ? 'oklch(0.28 0.015 260)' : TC_COLOR.fg,
                color: activeIdx === -1 ? TC_COLOR.fgDim : TC_COLOR.bg,
                width: T.nextSize, height: T.nextSize,
                cursor: activeIdx === -1 ? 'default' : 'pointer',
                fontFamily: "'Space Grotesk', system-ui",
                fontSize: T.nextSize * 0.42, fontWeight: 700, lineHeight: 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: activeIdx === -1 ? 'none' : '0 10px 28px oklch(0.1 0.01 260 / 0.5)',
                opacity: activeIdx === -1 ? 0.4 : 1,
                transition: 'background .3s, color .3s, opacity .3s',
                pointerEvents: 'auto',
              }}>→</button>

            {/* Pause — on the right */}
            <button onClick={t.phase === 'running' ? t.pause : t.resume}
              aria-label={t.phase === 'running' ? 'Pause' : 'Resume'}
              style={{
                position: 'absolute',
                left: T.nextSize / 2 + 64,
                top: '50%', transform: 'translateY(-50%)',
                border: 'none', borderRadius: T.pauseSize / 2,
                background: t.phase === 'running' ? 'oklch(0.28 0.015 260)' : color,
                color: t.phase === 'running' ? TC_COLOR.fg : TC_COLOR.bg,
                width: T.pauseSize, height: T.pauseSize, cursor: 'pointer',
                fontSize: T.pauseSize * 0.32,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: t.phase === 'running' ? 'none' : `0 6px 18px ${color}`,
                transition: 'background .3s, color .3s',
                pointerEvents: 'auto',
              }}>{t.phase === 'running' ? '❙❙' : '▶'}</button>
          </div>
        </div>
      )}

      {/* Pause-only fallback when there is no agenda */}
      {!hasAgenda && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button onClick={t.phase === 'running' ? t.pause : t.resume}
            aria-label={t.phase === 'running' ? 'Pause' : 'Resume'}
            style={{
              border: 'none', borderRadius: T.pauseSize / 2,
              background: t.phase === 'running' ? 'oklch(0.28 0.015 260)' : color,
              color: t.phase === 'running' ? TC_COLOR.fg : TC_COLOR.bg,
              width: T.pauseSize, height: T.pauseSize, cursor: 'pointer',
              fontSize: T.pauseSize * 0.32,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: t.phase === 'running' ? 'none' : `0 6px 18px ${color}`,
              transition: 'background .3s, color .3s',
            }}>{t.phase === 'running' ? '❙❙' : '▶'}</button>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { VariantFinal });

// ─────────────────────────────────────────────────────────────
// PaceGauge — a needle that tilts left (slow) or right (fast).
// Centre vertical bar = 0 (on plan). The horizontal needle swings
// from that centre; length & tilt encode magnitude & direction.
//   paceMs > 0  →  ahead  →  needle swings RIGHT, green
//   paceMs < 0  →  behind →  needle swings LEFT,  orange/red
// ─────────────────────────────────────────────────────────────
function PaceGauge({ paceMs, sensitivityMs = 60_000 }) {
  // Clamp to [-1, 1]
  const norm = Math.max(-1, Math.min(1, paceMs / sensitivityMs));
  // Smooth-ease the tilt for a playful feel
  const tilt = Math.sign(norm) * Math.pow(Math.abs(norm), 0.75);

  // Visual dimensions
  const w = 300, h = 56;
  const cx = w / 2, cy = h / 2;
  const maxLen = (w / 2) - 14;
  const needleLen = Math.abs(tilt) * maxLen;

  // Color based on magnitude+direction
  let needleColor;
  if (paceMs >= 0) {
    // ahead: neutral → green as magnitude grows
    needleColor = Math.abs(tilt) < 0.08 ? TC_COLOR.fgDim : TC_COLOR.green;
  } else {
    // behind: yellow → orange → red
    const mag = Math.abs(tilt);
    needleColor = mag < 0.08 ? TC_COLOR.fgDim
      : mag < 0.4 ? TC_COLOR.yellow
      : mag < 0.8 ? TC_COLOR.orange
      : TC_COLOR.red;
  }

  // Label
  const absMs = Math.abs(paceMs);
  const label = absMs < 5_000 ? 'On plan'
    : paceMs > 0 ? `${tcFmt(absMs)} ahead`
    : `${tcFmt(absMs)} behind`;

  // Needle endpoints (left of centre for behind, right for ahead)
  const x2 = cx + (tilt >= 0 ? needleLen : -needleLen);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      marginBottom: 10, gap: 4,
    }}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h}
        style={{ maxWidth: w, display: 'block' }}>
        {/* Horizontal rail — hint at the swing axis */}
        <line x1={14} y1={cy} x2={w - 14} y2={cy}
          stroke={TC_COLOR.line} strokeWidth="1"
          strokeDasharray="2 4" opacity="0.5" />
        {/* Tick marks */}
        {[-1, -0.5, 0.5, 1].map((f, i) => (
          <line key={i}
            x1={cx + f * maxLen} y1={cy - 4}
            x2={cx + f * maxLen} y2={cy + 4}
            stroke={TC_COLOR.line} strokeWidth="1" opacity="0.6" />
        ))}
        {/* Centre vertical line — a dim guide */}
        <line x1={cx} y1={10} x2={cx} y2={h - 10}
          stroke={TC_COLOR.line} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        {/* The needle — swings from centre */}
        <line
          x1={cx} y1={cy}
          x2={x2} y2={cy}
          stroke={needleColor}
          strokeWidth="5"
          strokeLinecap="round"
          style={{ transition: 'x2 .5s cubic-bezier(.4,1.4,.4,1), stroke .4s' }}
        />
        {/* Tip dot */}
        <circle cx={x2} cy={cy} r="5" fill={needleColor}
          style={{ transition: 'cx .5s cubic-bezier(.4,1.4,.4,1), fill .4s' }} />
        {/* Hub */}
        <circle cx={cx} cy={cy} r="3" fill={TC_COLOR.fg} />
      </svg>
      {/* Low-key label under the gauge */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', width: '100%',
        fontSize: 9, letterSpacing: 2, textTransform: 'uppercase',
        color: TC_COLOR.fgDim, fontWeight: 700,
        paddingLeft: 14, paddingRight: 14,
      }}>
        <span>slow</span>
        <span style={{
          color: needleColor, letterSpacing: 1,
          fontFamily: "'JetBrains Mono', monospace", fontVariantNumeric: 'tabular-nums',
          transition: 'color .4s',
        }}>{label}</span>
        <span>fast</span>
      </div>
    </div>
  );
}

Object.assign(window, { PaceGauge });
