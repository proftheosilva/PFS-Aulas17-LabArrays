import { CHAPTERS } from '../data/chapters';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PALETTE,
  clamp,
  drawArrow,
  drawBlueprintBackground,
  drawCalloutLabel,
  drawDashedBox,
  drawMemoryCell,
  drawRoundedBox,
  drawShelfDrawer,
  drawSubtitleBar,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  rangeProgress
} from './drawingPrimitives';

export interface SandboxState {
  items: string[];
  inspectedIndex: number | null; // null = none, items.length = undefined check
  lastActionLabel: string;
  actionProgress: number; // 0..1 animation progress for push/pop/inspect
  lastActionType: 'push' | 'pop' | 'inspect' | 'reset' | null;
  poppedValue?: string;
}

export interface RenderOptions {
  mode: 'lesson' | 'sandbox';
  chapterIndex: number;
  chapterProgress: number; // 0..1
  showLabels: boolean;
  showSubtitles: boolean;
  timeSec: number;
  sandbox: SandboxState;
}

function getActiveSubtitle(chapterIndex: number, progress: number): string {
  const chapter = CHAPTERS[chapterIndex];
  if (!chapter) return '';
  const cue = chapter.subtitles.find(
    (s) => progress >= s.startRatio && progress <= s.endRatio
  );
  return cue ? cue.text : chapter.subtitles[chapter.subtitles.length - 1]?.text ?? '';
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  opts: RenderOptions
): void {
  if (opts.mode === 'sandbox') {
    renderSandboxScene(ctx, opts);
    return;
  }

  const chapter = CHAPTERS[opts.chapterIndex] ?? CHAPTERS[0];
  drawBlueprintBackground(
    ctx,
    `CAPÍTULO ${chapter.id + 1} DE ${CHAPTERS.length} · ${chapter.year}`,
    chapter.title,
    'EVOLUÇÃO DA MEMÓRIA & ARRAYS'
  );

  switch (opts.chapterIndex) {
    case 0:
      renderChapter1945(ctx, opts.chapterProgress, opts.showLabels, opts.timeSec);
      break;
    case 1:
      renderChapter1967Offset(ctx, opts.chapterProgress, opts.showLabels, opts.timeSec);
      break;
    case 2:
      renderChapter1995Dynamic(ctx, opts.chapterProgress, opts.showLabels);
      break;
    case 3:
      renderChapterShelfMetaphor(ctx, opts.chapterProgress, opts.showLabels);
      break;
    case 4:
      renderChapterLengthMinusOne(ctx, opts.chapterProgress, opts.showLabels, opts.timeSec);
      break;
  }

  if (opts.showSubtitles) {
    const sub = getActiveSubtitle(opts.chapterIndex, opts.chapterProgress);
    drawSubtitleBar(ctx, sub);
  }
}

/* ============================================================================
 * CHAPTER 1: 1945 — John von Neumann & Memória RAM (EDVAC)
 * ========================================================================== */
function renderChapter1945(
  ctx: CanvasRenderingContext2D,
  p: number,
  showLabels: boolean,
  timeSec: number
): void {
  const intro = easeOutCubic(rangeProgress(p, 0, 0.2));
  const moveT = easeInOutCubic(rangeProgress(p, 0.28, 0.72));
  const lockT = easeOutCubic(rangeProgress(p, 0.72, 0.92));

  // Left/Top Concept Box: Scattered Variables
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    56,
    92,
    430,
    185,
    12,
    'rgba(30, 41, 59, 0.65)',
    'rgba(148, 163, 184, 0.25)',
    1.5
  );
  ctx.font = '700 16px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Antes do Array: Variáveis Isoladas', 76, 110);

  ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText('Endereços espalhados sem ordem na memória:', 76, 136);
  ctx.restore();

  // Right/Top Concept Box: EDVAC Architecture Card
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    514,
    92,
    710,
    185,
    12,
    'rgba(15, 23, 42, 0.85)',
    'rgba(56, 189, 248, 0.3)',
    1.5
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.azure;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('1945 · RELATÓRIO EDVAC (JOHN VON NEUMANN)', 536, 110);

  ctx.font = '700 20px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText('Memória RAM = Sequência Numerada de Endereços', 536, 138);

  ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText(
    'O Array nasceu para guardar vários dados lado a lado em endereços vizinhos,',
    536,
    176
  );
  ctx.fillText(
    'evitando que o computador precise caçar informações espalhadas pela RAM.',
    536,
    200
  );

  // Subtle bus pulse line
  const pulseX = 536 + ((timeSec * 160) % 660);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(536, 244);
  ctx.lineTo(1200, 244);
  ctx.stroke();

  ctx.fillStyle = PALETTE.azure;
  ctx.beginPath();
  ctx.arc(pulseX, 244, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // RAM Strip (8 sequential cells at bottom)
  const cellW = 132;
  const cellH = 104;
  const gap = 14;
  const startX = (CANVAS_WIDTH - (8 * cellW + 7 * gap)) / 2;
  const ramY = 445;

  // RAM container rail
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    startX - 24,
    ramY - 46,
    8 * cellW + 7 * gap + 48,
    cellH + 104,
    16,
    'rgba(15, 23, 42, 0.72)',
    'rgba(51, 65, 85, 0.8)',
    1.5
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('MEMÓRIA RAM LINEAR (SEQUÊNCIA DE ENDEREÇOS)', startX, ramY - 28);
  ctx.restore();

  const addresses = [
    '0x100',
    '0x101',
    '0x102',
    '0x103',
    '0x104',
    '0x105',
    '0x106',
    '0x107'
  ];

  for (let i = 0; i < 8; i++) {
    const cx = startX + i * (cellW + gap);
    const isSnapped = i < 4 && moveT > 0.92;
    drawMemoryCell(ctx, {
      x: cx,
      y: ramY,
      w: cellW,
      h: cellH,
      address: addresses[i],
      occupied: isSnapped,
      accent: isSnapped ? PALETTE.emerald : PALETTE.azure,
      highlight: isSnapped && lockT > 0.2,
      alpha: intro
    });
  }

  // Scattered data blocks that fly into 0x100..0x103
  const items = [
    { label: '"HTML"', sx: 92, sy: 175, addr: '0x8F' },
    { label: '"CSS"', sx: 232, sy: 215, addr: '0x14' },
    { label: '"JS"', sx: 365, sy: 168, addr: '0xD2' },
    { label: '"React"', sx: 175, sy: 230, addr: '0x4A' }
  ];

  items.forEach((item, idx) => {
    const targetX = startX + idx * (cellW + gap) + 12;
    const targetY = ramY + 18;
    const localT = clamp((moveT - idx * 0.08) / 0.76);
    const eased = easeOutBack(localT);
    const curX = lerp(item.sx, targetX, eased);
    const curY = lerp(item.sy, targetY, eased) - Math.sin(localT * Math.PI) * 55;
    const curW = lerp(104, cellW - 24, eased);
    const curH = lerp(42, cellH - 36, eased);

    // Draw original ghost address tag when scattered
    if (localT < 0.85) {
      ctx.save();
      ctx.globalAlpha = (1 - localT) * 0.7 * intro;
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = PALETTE.amber;
      ctx.textAlign = 'center';
      ctx.fillText(item.addr, item.sx + 52, item.sy - 6);
      ctx.restore();
    }

    drawRoundedBox(
      ctx,
      curX,
      curY,
      curW,
      curH,
      8,
      localT > 0.9 ? 'rgba(16, 185, 129, 0.22)' : 'rgba(56, 189, 248, 0.24)',
      localT > 0.9 ? PALETTE.emerald : PALETTE.azure,
      2
    );

    ctx.font = '700 16px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, curX + curW / 2, curY + curH / 2);
  });

  // Contiguous array bracket highlighting 0x100..0x103
  if (lockT > 0.05) {
    const bracketW = 4 * cellW + 3 * gap;
    ctx.save();
    ctx.globalAlpha = lockT;
    ctx.strokeStyle = PALETTE.emerald;
    ctx.lineWidth = 3;
    const by = ramY + cellH + 18;
    ctx.beginPath();
    ctx.moveTo(startX, by - 8);
    ctx.lineTo(startX, by + 6);
    ctx.lineTo(startX + bracketW, by + 6);
    ctx.lineTo(startX + bracketW, by - 8);
    ctx.stroke();

    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.emerald;
    ctx.textAlign = 'center';
    ctx.fillText(
      'Array: Bloco Contíguo (4 dados lado a lado na RAM)',
      startX + bracketW / 2,
      by + 28
    );
    ctx.restore();
  }

  if (showLabels && lockT > 0.35) {
    drawCalloutLabel(
      ctx,
      startX + cellW * 2 + gap * 1.5,
      ramY - 6,
      startX + cellW * 2 + 120,
      340,
      'Endereços vizinhos garantem leitura imediata',
      PALETTE.azure,
      'left',
      lockT
    );
  }
}

/* ============================================================================
 * CHAPTER 2: 1967 / 1972 — BCPL, Linguagem C e o Índice 0 (Offset)
 * ========================================================================== */
function renderChapter1967Offset(
  ctx: CanvasRenderingContext2D,
  p: number,
  showLabels: boolean,
  timeSec: number
): void {
  const intro = easeOutCubic(rangeProgress(p, 0, 0.2));
  const arc0 = easeOutCubic(rangeProgress(p, 0.22, 0.42));
  const arc1 = easeOutCubic(rangeProgress(p, 0.42, 0.6));
  const arc2 = easeOutCubic(rangeProgress(p, 0.6, 0.78));
  const jsTag = easeOutCubic(rangeProgress(p, 0.78, 0.96));

  // Top comparison strip: FORTRAN 1957 vs BCPL / C 1967-1972
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    60,
    92,
    520,
    108,
    12,
    'rgba(30, 41, 59, 0.55)',
    'rgba(148, 163, 184, 0.3)',
    1.5
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('1957 · FORTRAN (Contagem Humana)', 82, 120);
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText('Índices:  [1]   [2]   [3]   [4]', 82, 156);
  ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText('Exigia subtrair 1 na conta do hardware', 82, 182);

  // BCPL & C Card
  drawRoundedBox(
    ctx,
    610,
    92,
    610,
    108,
    12,
    'rgba(2, 132, 199, 0.16)',
    PALETTE.azure,
    2
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.azure;
  ctx.fillText('1967 / 1972 · BCPL (M. Richards) & C (D. Ritchie)', 634, 120);
  ctx.font = '700 19px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText('Índices:  [0]   [1]   [2]   [3]   (Offset)', 634, 156);
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.emerald;
  ctx.fillText('O índice é a distância (em passos) a partir do início!', 634, 182);
  ctx.restore();

  // Main RAM Block centered
  const cellW = 190;
  const cellH = 114;
  const gap = 28;
  const totalW = 4 * cellW + 3 * gap;
  const startX = (CANVAS_WIDTH - totalW) / 2;
  const ramY = 395;

  // Base pointer arrow pointing to left edge of cell 0
  const baseX = startX + cellW / 2;
  ctx.save();
  ctx.globalAlpha = intro;
  drawArrow(ctx, baseX, 276, baseX, ramY - 34, PALETTE.amber, 3, 11);
  drawRoundedBox(
    ctx,
    baseX - 96,
    236,
    192,
    36,
    8,
    'rgba(217, 119, 6, 0.18)',
    PALETTE.amber,
    1.5
  );
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Início (Base): 0x100', baseX, 254);
  ctx.restore();

  const items = ['"HTML"', '"CSS"', '"JS"', '"React"'];
  const addresses = ['0x100', '0x101', '0x102', '0x103'];

  for (let i = 0; i < 4; i++) {
    const cx = startX + i * (cellW + gap);
    const active =
      (i === 0 && arc0 > 0.3) ||
      (i === 1 && arc1 > 0.3) ||
      (i === 2 && arc2 > 0.3) ||
      (i === 3 && arc2 > 0.7);
    drawMemoryCell(ctx, {
      x: cx,
      y: ramY,
      w: cellW,
      h: cellH,
      address: addresses[i],
      value: items[i],
      indexLabel: `[${i}]`,
      occupied: true,
      highlight: active,
      accent: i === 0 ? PALETTE.amber : PALETTE.azure,
      alpha: intro
    });
  }

  // Offset distance arcs from Base (cell 0 center) to cell i center
  const drawOffsetHop = (targetIdx: number, t: number, label: string, color: string) => {
    if (t <= 0.02) return;
    const x1 = startX + cellW / 2;
    const x2 = startX + targetIdx * (cellW + gap) + cellW / 2;
    const curX = lerp(x1, x2, t);
    const yBase = ramY - 26;

    ctx.save();
    ctx.globalAlpha = clamp(t * 2);
    if (targetIdx === 0) {
      // Zero-distance loop pulse
      const radius = 20 + Math.sin(timeSec * 4) * 2;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x1, ramY - 38, radius, 0, Math.PI * 2);
      ctx.stroke();

      drawRoundedBox(ctx, x1 - 76, ramY - 96, 152, 32, 8, '#0F172A', color, 1.5);
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x1, ramY - 80);
    } else {
      const curveH = -45 - targetIdx * 24;
      drawArrow(ctx, x1, yBase, curX, yBase, color, 2.5, 9, curveH);
      if (t > 0.7) {
        const midX = (x1 + x2) / 2;
        const labelY = yBase + curveH * 0.54;
        drawRoundedBox(
          ctx,
          midX - 78,
          labelY - 16,
          156,
          30,
          8,
          '#0F172A',
          color,
          1.5
        );
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, midX, labelY - 1);
      }
    }
    ctx.restore();
  };

  drawOffsetHop(0, arc0, '+0 passos (offset 0)', PALETTE.amber);
  drawOffsetHop(1, arc1, '+1 passo -> [1]', PALETTE.azure);
  drawOffsetHop(2, arc2, '+2 passos -> [2]', PALETTE.emerald);

  // Formula bar at bottom
  ctx.save();
  ctx.globalAlpha = clamp(arc0);
  drawRoundedBox(
    ctx,
    200,
    560,
    880,
    66,
    12,
    'rgba(15, 23, 42, 0.9)',
    'rgba(56, 189, 248, 0.35)',
    1.5
  );
  ctx.font = '600 19px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'Endereço = Início (0x100) + Índice   |   0x100 + 0 = 0x100',
    CANVAS_WIDTH / 2,
    584
  );
  if (jsTag > 0.05) {
    ctx.globalAlpha = jsTag;
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.emerald;
    ctx.fillText(
      'JavaScript herdou essa convenção de C: todo Array começa no índice [0].',
      CANVAS_WIDTH / 2,
      609
    );
  }
  ctx.restore();

  if (showLabels && arc1 > 0.5) {
    drawCalloutLabel(
      ctx,
      startX + 3 * (cellW + gap) + cellW / 2,
      ramY + cellH / 2,
      startX + 3 * (cellW + gap) + cellW / 2,
      280,
      'Distância 3 = índice [3]',
      PALETTE.emerald,
      'center',
      arc2
    );
  }
}

/* ============================================================================
 * CHAPTER 3: 1995 — Brendan Eich & Arrays Dinâmicos no JavaScript
 * ========================================================================== */
function renderChapter1995Dynamic(
  ctx: CanvasRenderingContext2D,
  p: number,
  showLabels: boolean
): void {
  const intro = easeOutCubic(rangeProgress(p, 0, 0.18));
  const bounceT = rangeProgress(p, 0.18, 0.42);
  const pushT = easeOutBack(rangeProgress(p, 0.42, 0.68));
  const popT = easeInOutCubic(rangeProgress(p, 0.72, 0.94));

  // Left Panel: C / Java antigos (Fixed Size)
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    56,
    96,
    540,
    520,
    14,
    'rgba(30, 41, 59, 0.52)',
    'rgba(148, 163, 184, 0.3)',
    1.5
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.coral;
  ctx.textAlign = 'left';
  ctx.fillText('ANTES · C / JAVA ANTIGOS (TAMANHO FIXO)', 82, 130);

  ctx.font = '700 20px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText('Precisava fixar o tamanho antes', 82, 160);

  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText('char* lista[3];  // travado em 3 espaços', 82, 194);

  // Steel fixed cage of 3 slots
  const leftCellW = 136;
  const leftCellH = 98;
  const leftStartX = 94;
  const leftY = 290;

  // Rigid cage border
  drawRoundedBox(
    ctx,
    leftStartX - 14,
    leftY - 18,
    3 * leftCellW + 2 * 14 + 28,
    leftCellH + 36,
    12,
    'rgba(15, 23, 42, 0.65)',
    '#64748B',
    4
  );

  const fixedVals = ['"HTML"', '"CSS"', '"JS"'];
  for (let i = 0; i < 3; i++) {
    drawMemoryCell(ctx, {
      x: leftStartX + i * (leftCellW + 14),
      y: leftY,
      w: leftCellW,
      h: leftCellH,
      address: `0x20${i}`,
      value: fixedVals[i],
      indexLabel: `[${i}]`,
      occupied: true,
      accent: '#94A3B8'
    });
  }

  // 4th item bouncing off the steel wall
  const wallX = leftStartX + 3 * leftCellW + 2 * 14 + 14;
  const approach = bounceT < 0.5 ? easeOutCubic(bounceT * 2) : 1 - easeInOutCubic((bounceT - 0.5) * 2);
  const blockX = lerp(520, wallX + 6, approach);
  const blockY = leftY + 20;

  drawRoundedBox(
    ctx,
    blockX - 48,
    blockY,
    96,
    56,
    8,
    'rgba(244, 63, 94, 0.2)',
    PALETTE.coral,
    2
  );
  ctx.font = '700 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('"React"', blockX, blockY + 28);

  if (bounceT > 0.35) {
    drawRoundedBox(
      ctx,
      110,
      475,
      430,
      54,
      10,
      'rgba(225, 29, 72, 0.14)',
      PALETTE.coral,
      1.5
    );
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FDA4AF';
    ctx.fillText('Sem espaço extra! Tamanho fixo bloqueia o 4º item.', 325, 502);
  }
  ctx.restore();

  // Right Panel: 1995 JavaScript (Dynamic Array)
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    624,
    96,
    600,
    520,
    14,
    'rgba(2, 132, 199, 0.10)',
    PALETTE.azure,
    2
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.emerald;
  ctx.textAlign = 'left';
  ctx.fillText('1995 · JAVASCRIPT (BRENDAN EICH)', 650, 130);

  ctx.font = '700 20px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText('Arrays Dinâmicos: crescem e encolhem na hora', 650, 160);

  const activeMethod =
    popT > 0.05
      ? 'materias.pop();           // remove o último e libera RAM'
      : pushT > 0.05
        ? 'materias.push("React");   // expande o array na hora!'
        : 'const materias = ["HTML", "CSS", "JS"];';

  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = popT > 0.05 ? PALETTE.coral : PALETTE.emerald;
  ctx.fillText(activeMethod, 650, 194);

  // Elastic dynamic container
  const rCellW = 114;
  const rCellH = 98;
  const rGap = 14;
  const rStartX = 660;
  const rY = 290;

  // Dynamic count interpolates from 3 -> 4 (push) -> 3 (pop)
  const extraSlots = pushT * (1 - popT);
  const elasticWidth = (3 + extraSlots) * rCellW + (2 + extraSlots) * rGap + 28;

  drawRoundedBox(
    ctx,
    rStartX - 14,
    rY - 18,
    elasticWidth,
    rCellH + 36,
    12,
    'rgba(16, 185, 129, 0.09)',
    popT > 0.1 && popT < 0.9 ? PALETTE.coral : PALETTE.emerald,
    2.5
  );

  const jsVals = ['"HTML"', '"CSS"', '"JS"'];
  for (let i = 0; i < 3; i++) {
    drawMemoryCell(ctx, {
      x: rStartX + i * (rCellW + rGap),
      y: rY,
      w: rCellW,
      h: rCellH,
      address: `0x40${i}`,
      value: jsVals[i],
      indexLabel: `[${i}]`,
      occupied: true,
      accent: PALETTE.emerald
    });
  }

  // 4th dynamic slot ("React") sliding in during pushT and sliding out during popT
  if (extraSlots > 0.05) {
    const slot4X = rStartX + 3 * (rCellW + rGap);
    const slideOffset = (1 - pushT) * 65 + popT * -90;
    const alpha4 = clamp(pushT * 1.4) * (1 - clamp(popT * 1.3));
    drawMemoryCell(ctx, {
      x: slot4X,
      y: rY + slideOffset,
      w: rCellW,
      h: rCellH,
      address: '0x403',
      value: '"React"',
      indexLabel: '[3]',
      occupied: true,
      highlight: true,
      accent: popT > 0.05 ? PALETTE.coral : PALETTE.emerald,
      alpha: alpha4
    });
  }

  // Visual action tags for .push() and .pop()
  drawRoundedBox(
    ctx,
    654,
    475,
    255,
    54,
    10,
    pushT > 0.1 && popT < 0.1 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(15, 23, 42, 0.65)',
    pushT > 0.1 && popT < 0.1 ? PALETTE.emerald : '#334155',
    1.5
  );
  ctx.font = '700 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.emerald;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('.push() -> cresce', 781, 502);

  drawRoundedBox(
    ctx,
    935,
    475,
    255,
    54,
    10,
    popT > 0.05 ? 'rgba(244, 63, 94, 0.2)' : 'rgba(15, 23, 42, 0.65)',
    popT > 0.05 ? PALETTE.coral : '#334155',
    1.5
  );
  ctx.fillStyle = PALETTE.coral;
  ctx.fillText('.pop() -> encolhe', 1062, 502);

  if (showLabels) {
    drawCalloutLabel(
      ctx,
      rStartX + elasticWidth - 20,
      rY + rCellH / 2,
      1050,
      250,
      'Memória elástica automática',
      PALETTE.emerald,
      'center',
      intro
    );
  }
  ctx.restore();
}

/* ============================================================================
 * CHAPTER 4: A Metáfora da Estante Numerada: [0..N-1] e .length
 * ========================================================================== */
function renderChapterShelfMetaphor(
  ctx: CanvasRenderingContext2D,
  p: number,
  showLabels: boolean
): void {
  const intro = easeOutCubic(rangeProgress(p, 0, 0.2));
  const shelfT = easeOutCubic(rangeProgress(p, 0.15, 0.65));
  const lengthT = easeOutCubic(rangeProgress(p, 0.6, 0.9));

  // Code header card inside canvas
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    60,
    88,
    1160,
    64,
    12,
    'rgba(15, 23, 42, 0.92)',
    'rgba(56, 189, 248, 0.35)',
    1.5
  );
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'const materias = ["HTML", "CSS", "JavaScript", "React"];',
    CANVAS_WIDTH / 2,
    120
  );
  ctx.restore();

  // Left side: Single Variable = 1 Box
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    60,
    182,
    270,
    305,
    14,
    'rgba(30, 41, 59, 0.55)',
    'rgba(148, 163, 184, 0.3)',
    1.5
  );
  ctx.font = '700 16px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText('Variável Comum = 1 Caixa', 195, 212);

  drawRoundedBox(
    ctx,
    105,
    254,
    180,
    128,
    12,
    '#1E293B',
    PALETTE.amber,
    2
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('let curso =', 195, 286);
  ctx.font = '700 20px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.fillText('"HTML"', 195, 328);

  ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText('Guarda só 1 valor por vez.', 195, 426);
  ctx.restore();

  // Right/Main: Estante Numerada (4 drawers)
  const shelfX = 370;
  const shelfY = 182;
  const shelfW = 850;
  const shelfH = 305;

  ctx.save();
  ctx.globalAlpha = intro;
  // Shelf outer frame
  drawRoundedBox(
    ctx,
    shelfX,
    shelfY,
    shelfW,
    shelfH,
    16,
    'rgba(15, 23, 42, 0.85)',
    PALETTE.azure,
    2
  );
  ctx.font = '700 17px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = PALETTE.azure;
  ctx.textAlign = 'left';
  ctx.fillText('Array = Estante Numerada (gavetas a partir do 0)', shelfX + 26, shelfY + 28);
  ctx.restore();

  const materias = ['HTML', 'CSS', 'JavaScript', 'React'];
  const drawerW = 184;
  const drawerH = 166;
  const dGap = 20;
  const dStartX = shelfX + 26;
  const dY = shelfY + 68;

  materias.forEach((mat, i) => {
    const itemT = easeOutBack(clamp((shelfT - i * 0.16) / 0.45));
    const dx = dStartX + i * (drawerW + dGap);
    const dy = dY + (1 - itemT) * 40;
    drawShelfDrawer(ctx, {
      x: dx,
      y: dy,
      w: drawerW,
      h: drawerH,
      index: i,
      value: mat,
      highlight: i === 0 && lengthT > 0.2,
      accent: i === 0 ? PALETTE.emerald : PALETTE.azure,
      openOffset: i === 0 ? Math.sin(clamp(lengthT) * Math.PI) * 10 : 0,
      alpha: itemT
    });
  });

  // .length === 4 dimension bracket below shelf
  if (lengthT > 0.05) {
    ctx.save();
    ctx.globalAlpha = lengthT;
    const brX1 = dStartX;
    const brX2 = dStartX + 4 * drawerW + 3 * dGap;
    const brY = shelfY + shelfH + 26;

    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(brX1, brY - 10);
    ctx.lineTo(brX1, brY + 6);
    ctx.lineTo(brX2, brY + 6);
    ctx.lineTo(brX2, brY - 10);
    ctx.stroke();

    drawRoundedBox(
      ctx,
      (brX1 + brX2) / 2 - 210,
      brY + 18,
      420,
      42,
      10,
      'rgba(217, 119, 6, 0.16)',
      PALETTE.amber,
      1.5
    );
    ctx.font = '700 16px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.amber;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('materias.length === 4  (quantidade total)', (brX1 + brX2) / 2, brY + 39);
    ctx.restore();
  }

  // Callout labels inside canvas
  if (showLabels && shelfT > 0.6) {
    drawCalloutLabel(
      ctx,
      dStartX + drawerW / 2,
      dY + drawerH + 6,
      dStartX + 20,
      584,
      'Primeiro: materias[0]',
      PALETTE.emerald,
      'left',
      shelfT
    );
    drawCalloutLabel(
      ctx,
      dStartX + 3 * (drawerW + dGap) + drawerW / 2,
      dY + drawerH + 6,
      dStartX + 3 * (drawerW + dGap) + drawerW,
      584,
      'Último: materias[length - 1]',
      PALETTE.azure,
      'right',
      lengthT
    );
  }
}

/* ============================================================================
 * CHAPTER 5: length - 1 e o Mistério do undefined ([4] não existe)
 * ========================================================================== */
function renderChapterLengthMinusOne(
  ctx: CanvasRenderingContext2D,
  p: number,
  showLabels: boolean,
  timeSec: number
): void {
  const intro = easeOutCubic(rangeProgress(p, 0, 0.16));
  const checkLastT = easeOutCubic(rangeProgress(p, 0.16, 0.48));
  const checkUndefinedT = easeOutCubic(rangeProgress(p, 0.5, 0.84));
  const ruleT = easeOutCubic(rangeProgress(p, 0.82, 0.98));

  const materias = ['HTML', 'CSS', 'JavaScript', 'React'];
  const drawerW = 190;
  const drawerH = 172;
  const dGap = 22;
  const totalSlotsW = 5 * drawerW + 4 * dGap;
  const startX = (CANVAS_WIDTH - totalSlotsW) / 2;
  const shelfY = 178;

  // Shelf container enclosing indices 0..3 ONLY (leaving [4] visibly OUTSIDE!)
  const realShelfW = 4 * drawerW + 3 * dGap + 40;
  ctx.save();
  ctx.globalAlpha = intro;
  drawRoundedBox(
    ctx,
    startX - 20,
    shelfY - 58,
    realShelfW,
    drawerH + 102,
    16,
    'rgba(15, 23, 42, 0.85)',
    PALETTE.azure,
    2
  );
  ctx.font = '700 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.azure;
  ctx.textAlign = 'left';
  ctx.fillText('ESTANTE: materias (length = 4)  |  Índices válidos: [0..3]', startX, shelfY - 34);
  ctx.restore();

  // Draw the 4 valid drawers
  const lastHighlight = checkLastT > 0.2 && checkUndefinedT < 0.25;
  materias.forEach((mat, i) => {
    const isLast = i === 3;
    drawShelfDrawer(ctx, {
      x: startX + i * (drawerW + dGap),
      y: shelfY,
      w: drawerW,
      h: drawerH,
      index: i,
      value: mat,
      highlight: isLast && lastHighlight,
      accent: isLast ? PALETTE.emerald : PALETTE.azure,
      openOffset: isLast && lastHighlight ? 18 * Math.sin(clamp(checkLastT) * Math.PI * 0.85) : 0,
      alpha: intro
    });
  });

  // Draw Phantom [4] slot OUTSIDE the shelf border
  const phantomX = startX + 4 * (drawerW + dGap) + 12;
  const pulseAlpha = checkUndefinedT > 0.1 ? 0.75 + Math.sin(timeSec * 5) * 0.2 : 0.45;
  drawShelfDrawer(ctx, {
    x: phantomX,
    y: shelfY,
    w: drawerW,
    h: drawerH,
    index: 4,
    ghost: true,
    alpha: intro * pulseAlpha
  });

  // Evaluation Cards below
  // Card 1: materias[materias.length - 1] === "React"
  if (checkLastT > 0.05) {
    ctx.save();
    ctx.globalAlpha = checkLastT;
    drawRoundedBox(
      ctx,
      startX - 20,
      432,
      540,
      118,
      14,
      'rgba(5, 150, 105, 0.14)',
      PALETTE.emerald,
      2
    );
    ctx.font = '700 17px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.emerald;
    ctx.textAlign = 'left';
    ctx.fillText('materias[materias.length - 1]', startX + 8, 466);

    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.fillText('4 - 1 = 3  ->  materias[3] === "React"', startX + 8, 498);

    ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.fillText('Sempre use length - 1 para pegar o último item!', startX + 8, 528);

    // Arrow from card 1 to drawer [3]
    drawArrow(
      ctx,
      startX + 460,
      432,
      startX + 3 * (drawerW + dGap) + drawerW / 2,
      shelfY + drawerH + 14,
      PALETTE.emerald,
      2.5,
      10
    );
    ctx.restore();
  }

  // Card 2: materias[4] === undefined
  if (checkUndefinedT > 0.05) {
    ctx.save();
    ctx.globalAlpha = checkUndefinedT;
    drawRoundedBox(
      ctx,
      startX + 548,
      432,
      504,
      118,
      14,
      'rgba(225, 29, 72, 0.14)',
      PALETTE.coral,
      2
    );
    ctx.font = '700 17px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.coral;
    ctx.textAlign = 'left';
    ctx.fillText('materias[4]  ->  undefined', startX + 576, 466);

    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.fillText('[4] não existe dentro da estante!', startX + 576, 498);

    ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FDA4AF';
    ctx.fillText('Tentar ler após length - 1 evita bugs clássicos.', startX + 576, 528);

    drawArrow(
      ctx,
      phantomX + drawerW / 2,
      432,
      phantomX + drawerW / 2,
      shelfY + drawerH + 14,
      PALETTE.coral,
      2.5,
      10
    );
    ctx.restore();
  }

  if (showLabels && ruleT > 0.1) {
    drawCalloutLabel(
      ctx,
      phantomX + drawerW / 2,
      shelfY - 6,
      phantomX + drawerW / 2,
      106,
      'Fora do bloco de memória alocado',
      PALETTE.coral,
      'center',
      ruleT
    );
  }
}

/* ============================================================================
 * INTERACTIVE SANDBOX MODE: Live Estante Numerada + RAM Sync
 * ========================================================================== */
function renderSandboxScene(
  ctx: CanvasRenderingContext2D,
  opts: RenderOptions
): void {
  const { items, inspectedIndex, lastActionLabel, actionProgress, lastActionType, poppedValue } =
    opts.sandbox;

  drawBlueprintBackground(
    ctx,
    'LABORATÓRIO INTERATIVO · ESTANTE & MEMÓRIA RAM',
    `const materias = [${items.map((x) => `"${x}"`).join(', ')}];`,
    `length === ${items.length}`
  );

  const maxSlots = Math.max(items.length + 1, 5);
  const gap = 16;
  const availW = CANVAS_WIDTH - 140;
  const slotW = Math.min(182, Math.floor((availW - (maxSlots - 1) * gap) / maxSlots));
  const totalW = maxSlots * slotW + (maxSlots - 1) * gap;
  const startX = (CANVAS_WIDTH - totalW) / 2;

  // 1. Top Half: Estante Numerada
  const shelfY = 148;
  const drawerH = 150;
  const realShelfW =
    items.length > 0
      ? items.length * slotW + (items.length - 1) * gap + 32
      : slotW + 32;

  drawRoundedBox(
    ctx,
    startX - 16,
    shelfY - 46,
    realShelfW,
    drawerH + 74,
    14,
    'rgba(15, 23, 42, 0.85)',
    PALETTE.azure,
    2
  );
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.azure;
  ctx.textAlign = 'left';
  ctx.fillText(
    items.length > 0
      ? `ESTANTE: materias  |  Índices [0..${items.length - 1}]  |  .length === ${items.length}`
      : 'ESTANTE VAZIA: materias  |  .length === 0',
    startX,
    shelfY - 26
  );

  items.forEach((val, i) => {
    const isLast = i === items.length - 1;
    const isPushed = lastActionType === 'push' && isLast;
    const pushSlide = isPushed ? (1 - easeOutBack(actionProgress)) * -42 : 0;
    const isInspected = inspectedIndex === i;

    drawShelfDrawer(ctx, {
      x: startX + i * (slotW + gap),
      y: shelfY + pushSlide,
      w: slotW,
      h: drawerH,
      index: i,
      value: val,
      highlight: isInspected || (isPushed && actionProgress < 0.95),
      accent: isInspected
        ? i === items.length - 1
          ? PALETTE.emerald
          : PALETTE.azure
        : PALETTE.emerald,
      openOffset: isInspected ? 14 * easeOutCubic(actionProgress) : 0,
      alpha: isPushed ? clamp(actionProgress * 2) : 1
    });
  });

  // Popped animation flying out
  if (lastActionType === 'pop' && poppedValue && actionProgress < 0.95) {
    const popEase = easeOutCubic(actionProgress);
    const px = startX + items.length * (slotW + gap);
    drawShelfDrawer(ctx, {
      x: px,
      y: shelfY - popEase * 60,
      w: slotW,
      h: drawerH,
      index: items.length,
      value: poppedValue,
      accent: PALETTE.coral,
      highlight: true,
      alpha: 1 - popEase
    });
  }

  // Phantom [length] -> undefined drawer
  const phantomIdx = items.length;
  const phantomX = startX + phantomIdx * (slotW + gap) + 8;
  const inspectingUndefined = inspectedIndex === phantomIdx;

  drawShelfDrawer(ctx, {
    x: phantomX,
    y: shelfY,
    w: slotW,
    h: drawerH,
    index: phantomIdx,
    ghost: true,
    openOffset: inspectingUndefined ? 10 * easeOutCubic(actionProgress) : 0,
    alpha: inspectingUndefined ? 1 : 0.65
  });

  // 2. Bottom Half: Synchronized RAM Memory Addresses
  const ramY = 424;
  const cellH = 98;

  drawRoundedBox(
    ctx,
    startX - 16,
    ramY - 42,
    totalW + 32,
    cellH + 86,
    14,
    'rgba(15, 23, 42, 0.72)',
    'rgba(51, 65, 85, 0.8)',
    1.5
  );
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('MEMÓRIA RAM CONTÍGUA (Endereço = 0x100 + Índice)', startX, ramY - 22);

  for (let i = 0; i < maxSlots; i++) {
    const cx = startX + i * (slotW + gap) + (i >= items.length ? 8 : 0);
    const hasVal = i < items.length;
    const isInspected = inspectedIndex === i;
    const isPhantomTarget = i === items.length && inspectingUndefined;
    const addrHex = `0x${(0x100 + i).toString(16).toUpperCase()}`;

    drawMemoryCell(ctx, {
      x: cx,
      y: ramY,
      w: slotW,
      h: cellH,
      address: addrHex,
      value: hasVal ? `"${items[i]}"` : isPhantomTarget ? 'undefined' : undefined,
      indexLabel: hasVal ? `Base + ${i}` : isPhantomTarget ? `[${i}] livre` : 'livre',
      occupied: hasVal,
      ghost: isPhantomTarget,
      highlight: isInspected || isPhantomTarget,
      accent: isPhantomTarget ? PALETTE.coral : PALETTE.emerald
    });

    if (hasVal) {
      // Connector line from drawer to RAM cell
      ctx.save();
      ctx.strokeStyle = isInspected
        ? PALETTE.emerald
        : 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = isInspected ? 2.5 : 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(startX + i * (slotW + gap) + slotW / 2, shelfY + drawerH + 4);
      ctx.lineTo(cx + slotW / 2, ramY - 26);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Status feedback bar at bottom of canvas
  if (lastActionLabel) {
    drawSubtitleBar(ctx, lastActionLabel, 1);
  }
}
