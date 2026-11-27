export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const PALETTE = {
  bg: '#0F172A',
  bgPanel: '#162033',
  gridLine: 'rgba(148, 163, 184, 0.08)',
  gridAccent: 'rgba(56, 189, 248, 0.14)',
  surface: '#1E293B',
  surfaceElevated: '#26354C',
  border: '#334155',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  azure: '#38BDF8',
  azureDark: '#0284C7',
  emerald: '#34D399',
  emeraldDark: '#059669',
  amber: '#FBBF24',
  amberDark: '#D97706',
  coral: '#FB7185',
  coralDark: '#E11D48',
  violet: '#A78BFA'
};

export function clamp(val: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function rangeProgress(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp((t - start) / (end - start), 0, 1);
}

export function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.5
): void {
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawDashedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  fill?: string,
  dash: number[] = [6, 5],
  lineWidth = 2
): void {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.setLineDash(dash);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 2.5,
  headSize = 9,
  curveOffsetY = 0
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';

  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2 + curveOffsetY;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  if (curveOffsetY !== 0) {
    ctx.quadraticCurveTo(midX, midY, x2, y2);
  } else {
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();

  const angle =
    curveOffsetY !== 0
      ? Math.atan2(y2 - midY, x2 - midX)
      : Math.atan2(y2 - y1, x2 - x1);

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headSize * Math.cos(angle - Math.PI / 6),
    y2 - headSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - headSize * Math.cos(angle + Math.PI / 6),
    y2 - headSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCalloutLabel(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  labelX: number,
  labelY: number,
  text: string,
  accentColor: string,
  align: 'left' | 'right' | 'center' = 'left',
  alpha = 1
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
  const paddingX = 12;
  const textWidth = ctx.measureText(text).width;
  const boxW = textWidth + paddingX * 2;
  const boxH = 30;

  let boxX = labelX;
  if (align === 'center') boxX = labelX - boxW / 2;
  if (align === 'right') boxX = labelX - boxW;
  const boxY = labelY - boxH / 2;

  const anchorX =
    align === 'right' ? boxX + boxW : align === 'center' ? labelX : boxX;
  const elbowX = lerp(targetX, anchorX, 0.5);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(targetX, targetY);
  ctx.lineTo(elbowX, labelY);
  ctx.lineTo(anchorX, labelY);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(targetX, targetY, 4, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedBox(
    ctx,
    boxX,
    boxY,
    boxW,
    boxH,
    6,
    'rgba(15, 23, 42, 0.92)',
    accentColor,
    1.5
  );

  ctx.fillStyle = PALETTE.textPrimary;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, boxX + paddingX, labelY + 0.5);
  ctx.restore();
}

export function drawBlueprintBackground(
  ctx: CanvasRenderingContext2D,
  chapterBadge: string,
  chapterTitle: string,
  modeLabel?: string
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, '#0B1220');
  grad.addColorStop(1, '#111C33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle architectural grid
  ctx.save();
  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1;
  const step = 40;
  for (let x = 0; x <= CANVAS_WIDTH; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();

  // Top studio header inside canvas (so exported videos have crisp context)
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 66);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.lineTo(CANVAS_WIDTH, 66);
  ctx.stroke();

  // Left accent bar in header
  ctx.fillStyle = PALETTE.azure;
  ctx.fillRect(36, 20, 4, 26);

  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.azure;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(chapterBadge, 52, 24);

  ctx.font = '700 20px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText(chapterTitle, 52, 46);

  if (modeLabel) {
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.textAlign = 'right';
    ctx.fillText(modeLabel, CANVAS_WIDTH - 36, 35);
  }
  ctx.restore();
}

export function drawSubtitleBar(
  ctx: CanvasRenderingContext2D,
  text: string,
  alpha = 1
): void {
  if (!text || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  const maxWidth = 1040;
  const paddingX = 24;
  const textWidth = Math.min(ctx.measureText(text).width, maxWidth);
  const boxW = textWidth + paddingX * 2;
  const boxH = 44;
  const boxX = (CANVAS_WIDTH - boxW) / 2;
  const boxY = CANVAS_HEIGHT - 64;

  drawRoundedBox(
    ctx,
    boxX,
    boxY,
    boxW,
    boxH,
    10,
    'rgba(2, 6, 23, 0.88)',
    'rgba(56, 189, 248, 0.35)',
    1.2
  );

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_WIDTH / 2, boxY + boxH / 2 + 1, maxWidth);
  ctx.restore();
}

export interface MemoryCellOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  address: string;
  value?: string;
  indexLabel?: string;
  accent?: string;
  occupied?: boolean;
  highlight?: boolean;
  ghost?: boolean;
  alpha?: number;
}

export function drawMemoryCell(
  ctx: CanvasRenderingContext2D,
  opts: MemoryCellOptions
): void {
  const {
    x,
    y,
    w,
    h,
    address,
    value,
    indexLabel,
    accent = PALETTE.azure,
    occupied = false,
    highlight = false,
    ghost = false,
    alpha = 1
  } = opts;

  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Address plate above cell
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = highlight ? accent : PALETTE.textMuted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(address, x + w / 2, y - 8);

  // Subtle hardware pins at top and bottom
  ctx.fillStyle = occupied ? accent : '#475569';
  const pinW = 10;
  const pinCount = 3;
  const spacing = w / (pinCount + 1);
  for (let i = 1; i <= pinCount; i++) {
    const px = x + spacing * i - pinW / 2;
    ctx.fillRect(px, y - 4, pinW, 4);
    ctx.fillRect(px, y + h, pinW, 4);
  }

  if (ghost) {
    drawDashedBox(
      ctx,
      x,
      y,
      w,
      h,
      10,
      accent,
      'rgba(225, 29, 72, 0.08)',
      [6, 5],
      2
    );
  } else {
    const fill = occupied
      ? highlight
        ? 'rgba(56, 189, 248, 0.18)'
        : '#1E293B'
      : 'rgba(15, 23, 42, 0.6)';
    const stroke = highlight
      ? accent
      : occupied
        ? accent
        : 'rgba(71, 85, 105, 0.6)';
    drawRoundedBox(ctx, x, y, w, h, 10, fill, stroke, highlight ? 2.5 : 1.5);
  }

  // Value text
  if (value !== undefined) {
    ctx.font = '600 17px "IBM Plex Mono", monospace';
    ctx.fillStyle = ghost ? PALETTE.coral : PALETTE.textPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x + w / 2, y + h / 2, w - 16);
  } else {
    ctx.font = '400 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('livre', x + w / 2, y + h / 2);
  }

  // Optional index badge below cell
  if (indexLabel !== undefined) {
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.fillStyle = highlight ? accent : PALETTE.textSecondary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(indexLabel, x + w / 2, y + h + 12);
  }

  ctx.restore();
}

export interface ShelfDrawerOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  index: number;
  value?: string;
  accent?: string;
  highlight?: boolean;
  ghost?: boolean;
  openOffset?: number; // visual slide-out when inspected
  alpha?: number;
}

export function drawShelfDrawer(
  ctx: CanvasRenderingContext2D,
  opts: ShelfDrawerOptions
): void {
  const {
    x,
    y,
    w,
    h,
    index,
    value,
    accent = PALETTE.azure,
    highlight = false,
    ghost = false,
    openOffset = 0,
    alpha = 1
  } = opts;

  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const drawY = y - openOffset;

  if (ghost) {
    drawDashedBox(
      ctx,
      x,
      drawY,
      w,
      h,
      10,
      PALETTE.coral,
      'rgba(244, 63, 94, 0.09)',
      [7, 5],
      2
    );

    ctx.font = '700 16px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.coral;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`[${index}]`, x + w / 2, drawY + 28);

    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText('undefined', x + w / 2, drawY + h / 2 + 12);

    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FDA4AF';
    ctx.fillText('gaveta não existe', x + w / 2, drawY + h - 22);

    ctx.restore();
    return;
  }

  // Outer shelf cubby shadow
  drawRoundedBox(
    ctx,
    x + 4,
    drawY + 6,
    w,
    h,
    10,
    'rgba(2, 6, 23, 0.55)'
  );

  // Drawer body
  drawRoundedBox(
    ctx,
    x,
    drawY,
    w,
    h,
    10,
    highlight ? '#233554' : '#1E293B',
    highlight ? accent : '#475569',
    highlight ? 2.5 : 1.5
  );

  // Top index strip
  drawRoundedBox(
    ctx,
    x + 8,
    drawY + 8,
    w - 16,
    28,
    6,
    highlight ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.7)'
  );

  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = highlight ? accent : PALETTE.amber;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`índice [${index}]`, x + w / 2, drawY + 22);

  // Value string
  ctx.font = '700 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText(`"${value ?? ''}"`, x + w / 2, drawY + h / 2 + 8, w - 20);

  // Drawer handle bar at bottom
  drawRoundedBox(
    ctx,
    x + w / 2 - 22,
    drawY + h - 18,
    44,
    6,
    3,
    highlight ? accent : '#64748B'
  );

  ctx.restore();
}
