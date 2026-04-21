export function fmtMs(totalMs, { showSign = false } = {}) {
  const neg = totalMs < 0;
  const s = Math.abs(Math.round(totalMs / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  const core = h
    ? `${h}:${pad(m)}:${pad(sec)}`
    : `${pad(m)}:${pad(sec)}`;
  return (showSign ? (neg ? '−' : '+') : '') + core;
}
