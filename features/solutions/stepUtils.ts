import type { AlgorithmStep, StepOperation, ZoneKind } from '../../types';
import { buildFrame } from './frames';

export interface StepDraft {
  title: string;
  operation: StepOperation;
  narration: string;
  anchorIds: string[];
  variables: Record<string, string | number | boolean>;
  nums: number[];
  zones: ZoneKind[];
  focus?: number;
  partner?: number;
  pointers: { key: 'i' | 'p0' | 'p1' | 'p2' | 'ptr'; index: number; hint?: string | undefined }[];
  arrow?: { from: number; to: number; text: string };
  notes?: string[];
  metrics?: { label: string; value: string | number }[];
  final?: boolean;
}

const EXPRESSION_KEYS = /^(nums\[|p0 < p1$|i <= p2$|交换|被换|换回)/;

/**
 * 变量旁注只保留真正的局部变量（n / ptr / i / p0 / p1 / p2），
 * 表达式与说明性伪变量（nums[i]、p0 < p1、被换出的值）不进入代码面板。
 */
export function pickWatchVariables(variables: Record<string, string | number | boolean>) {
  return Object.fromEntries(
    Object.entries(variables)
      .filter(([name]) => !EXPRESSION_KEYS.test(name))
      .slice(0, 4)
  );
}

/** 所有解法共用：把草稿补上 id，并生成帧。 */
export function assembleSteps(drafts: StepDraft[]): AlgorithmStep[] {
  return drafts.map((draft, index) => ({
    id: index,
    title: draft.title,
    description: draft.narration,
    operation: draft.operation,
    narration: draft.narration,
    binding: { anchorIds: draft.anchorIds, variables: pickWatchVariables(draft.variables) },
    frame: buildFrame({
      nums: draft.nums,
      zones: draft.zones,
      focus: draft.focus,
      partner: draft.partner,
      pointers: draft.pointers,
      arrow: draft.arrow,
      notes: draft.notes,
      metrics: draft.metrics,
      final: draft.final
    })
  }));
}

/** 区域计算：颜色分类的三个解法都用 [0, x) 已是 0 之类的区间语义。 */
export function zonesFromIndices(options: {
  length: number;
  zeroEnd: number;
  oneEnd: number;
  twoStart?: number;
}): ZoneKind[] {
  const twoStart = options.twoStart ?? options.length;
  return Array.from({ length: options.length }, (_, index) => {
    if (index < options.zeroEnd) return 'zero';
    if (index >= twoStart) return 'two';
    if (index < options.oneEnd) return 'one';
    return 'unsorted';
  });
}
