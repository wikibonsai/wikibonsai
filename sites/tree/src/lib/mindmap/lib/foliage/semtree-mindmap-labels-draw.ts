// copied from memory-den src/den/lib/foliage/semtree-mindmap-labels-draw.ts
/**
 * THE MAP'S LABELS, PAINTED (feat_map-labels): the one hover label of
 * semtree-mindmap-labels.ts on a 2D canvas, for both maps. The 2d drawing
 * paints it on its own canvas (semtree-flatmap-draw.ts); the 3d radial tree
 * paints it on an OVERLAY canvas laid over the WebGL one (MapLabelOverlay),
 * so a label always shows whole, over every leaf and branch, whatever the
 * scene draws, and never moves with anything but its anchor.
 *
 * The look (the 2d map's, the den's chip): a small dark chip, the name in a
 * clean sans (the focus's bolder), a short underline in its branch's colour;
 * over the 3d tree a thin dark halo round the chip keeps it legible over
 * bright foliage.
 *
 * DOM: a canvas to measure on, and the overlay's canvas. Read only.
 */
import { chipOver, MAP_LABEL_PX, type MapLabelPaint } from './semtree-mindmap-labels';

/** the label's sans (markmap's own stack) */
export const MAP_LABEL_FONT: string = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
/** the 3d tree's chip (the den's dark chip, a touch denser over foliage) and its halo */
export const MAP_LABEL_CHIP: string = 'rgba(16, 16, 16, 0.8)';
export const MAP_LABEL_HALO: string = 'rgba(0, 0, 0, 0.55)';

/** the leader's halo on the dark (the 3d tree's, the dark paper's) */
export const MAP_LABEL_LEADER_HALO: string = 'rgba(0, 0, 0, 0.45)';

/** WHAT A LABEL IS PAINTED IN, one pair from one paper (fix: light paper's
    labels were its dark ink on the dark chip): the chip (css), its halo
    (css, or none), the leader's halo (css), and the chip as it stands over
    the paper (hex: what the ink is read against) */
export interface MapLabelTokens { chip: string; halo: string | null; leaderHalo: string; chipOn: number }
/** the tokens of a paper's colours (semtree-flatmap.ts FlatColors' chip, over its paper) */
export function mapLabelTokens(c: { bg: number; chip: { bg: string; halo?: string; leaderHalo?: string } }, halo: string | null = null): MapLabelTokens {
  return { chip: c.chip.bg, halo, leaderHalo: c.chip.leaderHalo ?? MAP_LABEL_LEADER_HALO, chipOn: chipOver(c.chip.bg, c.bg) };
}
/** the 3d tree's own tokens (its dark chip over the dark scene) */
export const MAP_LABEL_TOKENS_3D: MapLabelTokens = { chip: MAP_LABEL_CHIP, halo: MAP_LABEL_HALO, leaderHalo: MAP_LABEL_LEADER_HALO, chipOn: chipOver(MAP_LABEL_CHIP, 0x101418) };

export const mapLabelFont = (px: number, bold: boolean): string => `${bold ? 650 : 500} ${px.toFixed(2)}px ${MAP_LABEL_FONT}`;

const css = (h: number): string => `#${(h & 0xffffff).toString(16).padStart(6, '0')}`;

let measurer: CanvasRenderingContext2D | null = null;
const widths: Map<string, number> = new Map();
/** a label's text width at px (tree site only: measured at px to the quarter, then scaled, since the
    system sans changes its spacing with its size and a width scaled from 100 px came up short) */
export function labelTextWidth(text: string, px: number, bold: boolean = false): number {
  const at: number = Math.max(0.25, Math.round(px * 4) / 4);
  const k: string = `${bold ? 'b' : 'r'}${at}|${text}`;
  let w: number | undefined = widths.get(k);
  if (w === undefined) {
    if (measurer === null) { measurer = (document.createElement('canvas') as HTMLCanvasElement).getContext('2d'); }
    if (measurer === null) { throw new Error('map labels: no 2d context to measure on'); }
    measurer.font = mapLabelFont(at, bold);
    const m: number | undefined = measurer.measureText(text)?.width;
    w = Number.isFinite(m) ? (m as number) : text.length * at * 0.55;
    widths.set(k, w);
  }
  return (w * px) / at;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** ONE LABEL painted, a branch's or a leaf's alike, in css px on `ctx` (its transform the caller's) */
export function paintMapLabel(ctx: CanvasRenderingContext2D, p: MapLabelPaint, chip: string, halo: string | null = null): void {
  if (p.alpha < 0.01) { return; }
  const px: number = p.px, pad: number = px * MAP_LABEL_PX.pad;
  const w: number = p.x1 - p.x0, h: number = p.y1 - p.y0, cy: number = (p.y0 + p.y1) / 2;
  ctx.globalAlpha = Math.min(1, p.alpha);
  roundRect(ctx, p.x0, p.y0, w, h, 3);
  ctx.fillStyle = chip;
  ctx.fill();
  if (halo !== null) { ctx.strokeStyle = halo; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = mapLabelFont(px, p.bold);
  ctx.fillStyle = css(p.ink);
  ctx.fillText(p.text, p.x0 + pad, cy - px * 0.06);
  ctx.strokeStyle = css(p.line);
  ctx.lineWidth = Math.max(1.2, px * 0.12);
  ctx.beginPath(); ctx.moveTo(p.x0 + pad, cy + px * 0.55); ctx.lineTo(p.x0 + pad + p.textW, cy + px * 0.55); ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A LEADER: a thin line from a moved label's knot to its chip's nearest point, a dot at the knot, over the paper's halo */
export function paintMapLeader(ctx: CanvasRenderingContext2D, p: MapLabelPaint, halo: string = MAP_LABEL_LEADER_HALO): void {
  if (!p.leader || p.alpha < 0.01) { return; }
  const x: number = Math.min(Math.max(p.ax, p.x0), p.x1), y: number = Math.min(Math.max(p.ay, p.y0), p.y1);
  const lead: string = css(p.lead ?? p.line);
  ctx.globalAlpha = Math.min(1, p.alpha) * 0.85;
  ctx.strokeStyle = halo;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.ax, p.ay); ctx.lineTo(x, y); ctx.stroke();
  ctx.strokeStyle = lead;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(p.ax, p.ay); ctx.lineTo(x, y); ctx.stroke();
  ctx.fillStyle = lead;
  ctx.beginPath(); ctx.arc(p.ax, p.ay, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}
/** THE LABELS painted in one paper's tokens: every leader first, then every chip over them (the better ranked last, on top) */
/** (tree site only) the coloured dots a label carries in a row under its chip's underline: a ref's colours, none by default */
let labelDots: (ref: string) => readonly string[] = (): readonly string[] => [];
export function setMapLabelDots(dots: (ref: string) => readonly string[]): void { labelDots = dots; }
const LABEL_DOT_R: number = 2.5;
const LABEL_DOT_GAP: number = 2;
function paintMapLabelDots(ctx: CanvasRenderingContext2D, p: MapLabelPaint): void {
  const dots: readonly string[] = labelDots(p.ref);
  if (dots.length === 0) { return; }
  const y: number = p.y1 + LABEL_DOT_GAP + LABEL_DOT_R;
  ctx.save();
  ctx.globalAlpha = p.alpha;
  dots.forEach((c: string, i: number): void => {
    ctx.beginPath();
    ctx.arc(p.x0 + LABEL_DOT_GAP + LABEL_DOT_R + i * (2 * LABEL_DOT_R + LABEL_DOT_GAP), y, LABEL_DOT_R, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });
  ctx.restore();
}

export function paintMapLabels(ctx: CanvasRenderingContext2D, ps: ReadonlyArray<MapLabelPaint>, tok: MapLabelTokens): void {
  for (const p of ps) { paintMapLeader(ctx, p, tok.leaderHalo); }
  for (const p of ps) { paintMapLabel(ctx, p, tok.chip, tok.halo); paintMapLabelDots(ctx, p); }
}

/**
 * THE 3D TREE'S LABEL LAYER: a canvas laid exactly over a WebGL canvas
 * (its sibling, just after it, so the page's own HUD still stands over
 * both), never taking the pointer. paint() draws the labels a frame
 * places (px of the WebGL canvas), clear() none.
 */
export class MapLabelOverlay {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private painted: number = 0;
  constructor(private readonly over: HTMLCanvasElement, private tok: MapLabelTokens = MAP_LABEL_TOKENS_3D) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'map-label-layer';
    this.canvas.dataset.mapLabels = '';
    this.canvas.style.cssText = 'position:absolute;pointer-events:none;left:0;top:0;width:0;height:0;';
    const ctx: CanvasRenderingContext2D | null = this.canvas.getContext('2d');
    if (ctx === null) { throw new Error('map labels: the overlay has no 2d context'); }
    this.ctx = ctx;
    over.insertAdjacentElement('afterend', this.canvas);
  }
  /** the labels to show now, on a w x h (css px) WebGL canvas */
  paint(ps: ReadonlyArray<MapLabelPaint>, w: number, h: number): void {
    const dpr: number = Math.min(2, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
    const s = this.canvas.style;
    const left: string = `${this.over.offsetLeft}px`, top: string = `${this.over.offsetTop}px`;
    if (s.left !== left) { s.left = left; }
    if (s.top !== top) { s.top = top; }
    if (s.width !== `${w}px`) { s.width = `${w}px`; }
    if (s.height !== `${h}px`) { s.height = `${h}px`; }
    const cw: number = Math.max(1, Math.round(w * dpr)), ch: number = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, cw, ch);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintMapLabels(this.ctx, ps, this.tok);
    this.painted = ps.length;
    this.canvas.dataset.count = String(ps.filter((p: MapLabelPaint) => p.alpha >= 0.5).length);
  }
  /** the tokens to paint in (a host's paper) */
  setTokens(tok: MapLabelTokens): void { this.tok = tok; }
  clear(): void {
    if (this.painted === 0) { return; }
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.painted = 0;
    this.canvas.dataset.count = '0';
  }
  dispose(): void { this.canvas.remove(); }
}
