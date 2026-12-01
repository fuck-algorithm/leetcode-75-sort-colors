import type { CanvasNode, CanvasPointer, ZoneKind } from '../../types';

/**
 * 数组槽位布局：三种解法共用同一套坐标规则。
 * x = centerX + (index - (n-1)/2) * pitch，y 固定；
 * 位置只由“数组长度 + 索引”决定，跨步骤稳定，绝不使用随机偏移。
 */
// 数组带指针整体在 720 高的逻辑画布内垂直居中：内容约占 162..558。
export const CANVAS = { width: 1200, height: 720, centerX: 600, arrayY: 440 } as const;
const MAX_PITCH = 210;
const AVAILABLE_WIDTH = 1060;

export interface ArrayLayout {
  pitch: number;
  cellWidth: number;
  cellHeight: number;
  pointerTipY: number;
}

/** 按数组长度推导槽位尺寸：元素多时等比例压缩，整行始终落在画布安全区内。 */
export function computeArrayLayout(length: number): ArrayLayout {
  const n = Math.max(1, length);
  const pitch = Math.min(MAX_PITCH, AVAILABLE_WIDTH / n);
  const cellWidth = Math.max(3, pitch - Math.min(14, pitch * 0.12));
  // 槽位高度按宽度等比放大：短数组用更高的卡片把画布竖向空间用满（内容 ≥50% 高），
  // 大数组时自动收缩，保证整行 + 指针 + 刻度仍落在画布内。
  const cellHeight = Math.min(320, Math.max(18, cellWidth * 1.55));
  return {
    pitch,
    cellWidth,
    cellHeight,
    // 指针尖端与槽位顶边留 44px：区域标题（槽位上方 30px）不会被指针压住。
    pointerTipY: CANVAS.arrayY - cellHeight / 2 - 64
  };
}

export function cellCenterX(index: number, length: number, layout: ArrayLayout): number {
  return CANVAS.centerX + (index - (length - 1) / 2) * layout.pitch;
}

const COLOR_NAMES: Record<number, string> = { 0: '红', 1: '白', 2: '蓝' };

/** 槽位节点：id 只由索引决定（a0..aN-1），数组内容变化只换 label/swatch。 */
export function arrayCell(options: {
  index: number;
  length: number;
  layout: ArrayLayout;
  value: number;
  status?: CanvasNode['status'];
  zone?: ZoneKind;
  swatch?: string;
}): CanvasNode {
  return {
    id: `a${options.index}`,
    label: String(options.value),
    x: cellCenterX(options.index, options.length, options.layout),
    y: CANVAS.arrayY,
    shape: 'cell',
    radius: options.layout.cellHeight / 2,
    size: { width: options.layout.cellWidth, height: options.layout.cellHeight },
    status: options.status ?? 'idle',
    // 元素多时（宽度不够放文字）只保留数字，索引与颜色名交给刻度与图例。
    sublabel: options.layout.cellWidth >= 56 ? `[${options.index}] ${COLOR_NAMES[options.value]}` : undefined,
    zone: options.zone,
    swatch: options.swatch
  };
}

/** 指针标记：同一索引上的多个指针按固定顺序纵向错开，不会每帧跳动。 */
export function pointerMarker(options: {
  index: number;
  length: number;
  layout: ArrayLayout;
  label: string;
  hint: string;
  color: string;
  stackIndex?: number;
}): CanvasPointer {
  const stackIndex = options.stackIndex ?? 0;
  return {
    id: `pointer-${options.label}`,
    x: cellCenterX(Math.max(0, Math.min(options.length - 1, options.index)), options.length, options.layout),
    y: options.layout.pointerTipY - stackIndex * 56,
    label: options.label,
    hint: options.hint,
    color: options.color
  };
}

/** 稳定的指针配色：语义固定，不随步骤变化。 */
export const POINTER_COLORS = {
  i: '#6b7f79',
  p0: '#b3541e',
  p1: '#94651a',
  p2: '#1f7e63',
  ptr: '#94651a'
} as const;

/** 数据语义色：0 红、1 白、2 蓝（与图例一致，永不改色）。 */
export const SWATCH: Record<number, string> = {
  0: '#d94848',
  1: '#f4f8f6',
  2: '#2f6f9e'
};

export const ZONE_LABEL: Record<ZoneKind, string> = {
  zero: '0 区',
  one: '1 区',
  two: '2 区',
  unsorted: '待处理'
};
