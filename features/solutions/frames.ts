import type {
  CanvasArrow,
  CanvasFrame,
  CanvasLabel,
  CanvasNode,
  MetricItem,
  ZoneKind
} from '../../types';
import {
  arrayCell,
  CANVAS,
  cellCenterX,
  computeArrayLayout,
  pointerMarker,
  POINTER_COLORS,
  SWATCH
} from './arrayLayout';

export type PointerKey = 'i' | 'p0' | 'p1' | 'p2' | 'ptr';

export interface PointerSpec {
  key: PointerKey;
  index: number;
  hint?: string | undefined;
}

export interface FrameSpec {
  nums: number[];
  /** 每个索引当前所属分区；顺序必须与 nums 等长 */
  zones: ZoneKind[];
  focus?: number;
  partner?: number;
  pointers: PointerSpec[];
  arrow?: { from: number; to: number; text: string };
  notes?: string[];
  metrics?: MetricItem[];
  /** 最终帧：全部置 done，并按真实取值重新划分区域 */
  final?: boolean;
}

const POINTER_HINTS: Record<PointerKey, string> = {
  i: '检查位置',
  p0: '0 区右边界',
  p1: '1 区右边界',
  p2: '2 区左边界',
  ptr: '下一个目标位'
};

function zoneOfValue(value: number): ZoneKind {
  return value === 0 ? 'zero' : value === 1 ? 'one' : 'two';
}

function statusOf(options: {
  index: number;
  zone: ZoneKind;
  focus?: number;
  partner?: number;
  final?: boolean;
}): CanvasNode['status'] {
  // 每帧最多一个 current、一个 compare；其余按分区留痕（已确认区转 visited）。
  if (options.final) {
    return 'done';
  }
  if (options.index === options.focus) {
    return 'current';
  }
  if (options.index === options.partner) {
    return 'compare';
  }
  return options.zone === 'unsorted' ? 'idle' : 'visited';
}

/**
 * 所有解法共用的帧构建器：槽位坐标、状态、指针、交换箭头与指标都在这里生成，
 * 保证相邻步骤至少 60% 元素位置不变，也避免各解法各写一套坐标。
 */
export function buildFrame(spec: FrameSpec): CanvasFrame {
  const length = spec.nums.length;
  const layout = computeArrayLayout(length);
  const zones = spec.final
    ? spec.nums.map(zoneOfValue)
    : spec.zones;

  const nodes: CanvasNode[] = spec.nums.map((value, index) =>
    arrayCell({
      index,
      length,
      layout,
      value,
      zone: zones[index],
      swatch: SWATCH[value],
      status: statusOf({ index, zone: zones[index], focus: spec.focus, partner: spec.partner, final: spec.final })
    })
  );

  const usedIndexCount = new Map<number, number>();
  const pointers = spec.pointers
    .filter((pointer) => pointer.index >= 0 && pointer.index < length)
    .map((pointer) => {
      const stackIndex = usedIndexCount.get(pointer.index) ?? 0;
      usedIndexCount.set(pointer.index, stackIndex + 1);
      return pointerMarker({
        index: pointer.index,
        length,
        layout,
        label: pointer.key,
        hint: pointer.hint || POINTER_HINTS[pointer.key],
        color: POINTER_COLORS[pointer.key],
        stackIndex
      });
    });

  const arrows: CanvasArrow[] = [];
  if (spec.arrow && spec.arrow.from !== spec.arrow.to) {
    const y = CANVAS.arrayY + layout.cellHeight / 2 + 34;
    arrows.push({
      id: `swap-${spec.arrow.from}-${spec.arrow.to}`,
      from: { x: cellCenterX(spec.arrow.from, length, layout), y },
      to: { x: cellCenterX(spec.arrow.to, length, layout), y },
      text: spec.arrow.text,
      kind: 'transfer',
      curve: 26,
      labelPosition: 0.5,
      labelOffset: { x: 0, y: 14 }
    });
  }

  const labels: CanvasLabel[] = [];

  return {
    nodes,
    edges: [],
    arrows,
    labels,
    pointers,
    notes: spec.notes ?? [],
    metrics: spec.metrics
  };
}

