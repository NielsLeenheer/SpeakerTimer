// oklch → sRGB approximations, all high-chroma for stage visibility
export const COLORS = {
  bg:     '#181b28',  // oklch(0.16 0.012 260) — near-black blue-gray
  bgSoft: '#22263a',  // oklch(0.22 0.015 260)
  bgCard: '#262b3c',  // slightly lighter for cards
  fg:     '#f5f2ea',  // oklch(0.97 0.005 80) — off-white warm
  fgDim:  '#a0a3b8',  // oklch(0.72 0.01 260) — muted blue-gray
  line:   '#3a3e54',  // oklch(0.32 0.015 260) — subtle separator

  green:  '#4ade80',  // oklch(0.78 0.19 145) — bright lime green
  yellow: '#facc15',  // oklch(0.88 0.18 95)  — bright yellow
  orange: '#f97316',  // oklch(0.75 0.19 55)  — bright orange
  red:    '#f05555',  // oklch(0.68 0.25 25)  — bright red
};

export function stageColor(stage) {
  switch (stage) {
    case 'green':   return COLORS.green;
    case 'yellow':  return COLORS.yellow;
    case 'orange':  return COLORS.orange;
    default:        return COLORS.red;
  }
}

export function getStage(remainingMs, totalMs, thresholds) {
  if (remainingMs <= 0) return 'overtime';
  const ratio = totalMs > 0 ? remainingMs / totalMs : 0;
  if (ratio <= thresholds.red)    return 'red';
  if (ratio <= thresholds.orange) return 'orange';
  if (ratio <= thresholds.yellow) return 'yellow';
  return 'green';
}
