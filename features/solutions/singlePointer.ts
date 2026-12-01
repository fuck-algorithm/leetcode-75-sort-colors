import type { AlgorithmStep, CodeArtifact, Language } from '../../types';
import { assembleSteps, zonesFromIndices, type StepDraft } from './stepUtils';

const CODE: Record<Language, string> = {
  java: `class Solution {
  public void sortColors(int[] nums) {
    int n = nums.length, ptr = 0;
    for (int i = 0; i < n; i++) {
      if (nums[i] == 0) {
        swap(nums, i, ptr);
        ptr++;
      }
    }
    for (int i = ptr; i < n; i++) {
      if (nums[i] == 1) {
        swap(nums, i, ptr);
        ptr++;
      }
    }
  }
}`,
  python: `class Solution:
    def sortColors(self, nums):
        n, ptr = len(nums), 0
        for i in range(n):
            if nums[i] == 0:
                nums[i], nums[ptr] = nums[ptr], nums[i]
                ptr += 1
        for i in range(ptr, n):
            if nums[i] == 1:
                nums[i], nums[ptr] = nums[ptr], nums[i]
                ptr += 1`,
  go: `func sortColors(nums []int) {
	n, ptr := len(nums), 0
	for i := 0; i < n; i++ {
		if nums[i] == 0 {
			nums[i], nums[ptr] = nums[ptr], nums[i]
			ptr++
		}
	}
	for i := ptr; i < n; i++ {
		if nums[i] == 1 {
			nums[i], nums[ptr] = nums[ptr], nums[i]
			ptr++
		}
	}
}`,
  javascript: `function sortColors(nums) {
  const n = nums.length;
  let ptr = 0;
  for (let i = 0; i < n; i++) {
    if (nums[i] === 0) {
      [nums[i], nums[ptr]] = [nums[ptr], nums[i]];
      ptr++;
    }
  }
  for (let i = ptr; i < n; i++) {
    if (nums[i] === 1) {
      [nums[i], nums[ptr]] = [nums[ptr], nums[i]];
      ptr++;
    }
  }
}`
};

/** 四种语言共用同一组语义 anchor，避免切换语言后行号漂移。 */
const ANCHORS: Record<Language, Record<string, number[]>> = {
  java: {
    init: [3],
    checkZero: [4, 5],
    swapZero: [6],
    movePtr: [7],
    checkOne: [10, 11],
    swapOne: [12],
    movePtrTwo: [13],
    done: [16]
  },
  python: {
    init: [3],
    checkZero: [4, 5],
    swapZero: [6],
    movePtr: [7],
    checkOne: [8, 9],
    swapOne: [10],
    movePtrTwo: [11],
    done: [11]
  },
  go: {
    init: [2],
    checkZero: [3, 4],
    swapZero: [5],
    movePtr: [6],
    checkOne: [9, 10],
    swapOne: [11],
    movePtrTwo: [12],
    done: [15]
  },
  javascript: {
    init: [3],
    checkZero: [4, 5],
    swapZero: [6],
    movePtr: [7],
    checkOne: [10, 11],
    swapOne: [12],
    movePtrTwo: [13],
    done: [16]
  }
};

export function buildSinglePointerCodes(): Record<Language, CodeArtifact> {
  return {
    java: { language: 'java', code: CODE.java, anchorLineMap: ANCHORS.java },
    python: { language: 'python', code: CODE.python, anchorLineMap: ANCHORS.python },
    go: { language: 'go', code: CODE.go, anchorLineMap: ANCHORS.go },
    javascript: { language: 'javascript', code: CODE.javascript, anchorLineMap: ANCHORS.javascript }
  };
}

function metrics(phase: string, ptr: number, i: number | null) {
  return [
    { label: '阶段', value: phase },
    { label: 'ptr', value: ptr },
    { label: i === null ? '下一轮' : 'i', value: i === null ? '就绪' : i }
  ];
}

/**
 * 单指针法（两轮扫描）：第一轮把全部 0 换到头部，第二轮把全部 1 接到 0 之后。
 * 每个步骤只保留一个语义动作：比较 / 交换 / 移动指针 / 完成。
 */
export function buildSinglePointerSteps(input: number[]): AlgorithmStep[] {
  const nums = [...input];
  const n = nums.length;
  const drafts: StepDraft[] = [];
  let ptr = 0;

  const push = (draft: Omit<StepDraft, 'nums'>) => {
    drafts.push({ ...draft, nums: [...nums] });
  };

  push({
    title: '初始化：ptr 指向已确认区右边界',
    operation: 'init',
    narration: `先把 0 全部换到前面，再把 1 接到 0 之后；ptr 表示已确认区右边界。`,
    anchorIds: ['init'],
    variables: { n, ptr: 0, phase: '第一轮' },
    zones: zonesFromIndices({ length: n, zeroEnd: 0, oneEnd: 0 }),
    focus: 0,
    pointers: [{ key: 'ptr', index: 0, hint: '已确认区右边界' }],
    notes: ['两轮扫描', '原地交换'],
    metrics: metrics('第一轮·找 0', 0, null)
  });

  for (let i = 0; i < n; i++) {
    push({
      title: `第一轮：检查 nums[${i}] = ${nums[i]}`,
      operation: 'compare',
      narration:
        nums[i] === 0
          ? `nums[${i}] = 0，应放到 0 区末尾 ptr = ${ptr}，交换后 0 区右移一格。`
          : `nums[${i}] = ${nums[i]} 不是 0，留在原位；ptr 不动，[0, ${ptr}) 仍是已确认的 0 区。`,
      anchorIds: ['checkZero'],
      variables: { n, ptr, i, 'nums[i]': nums[i] },
      zones: zonesFromIndices({ length: n, zeroEnd: ptr, oneEnd: ptr }),
      focus: i,
      pointers: [
        { key: 'i', index: i, hint: '检查位置' },
        { key: 'ptr', index: ptr, hint: '0 区右边界' }
      ],
      notes: [`[0, ${ptr}) 已全是 0`],
      metrics: metrics('第一轮·找 0', ptr, i)
    });

    if (nums[i] === 0) {
      if (i !== ptr) {
        const displaced = nums[ptr];
        [nums[i], nums[ptr]] = [nums[ptr], nums[i]];
        push({
          title: `交换 nums[${i}] 与 nums[${ptr}]`,
          operation: 'swap',
          narration: `0 换到 ptr = ${ptr}，被换出的 ${displaced} 挪到 ${i} 继续等待检查。`,
          anchorIds: ['swapZero'],
          variables: { n, ptr, i, 被换出的值: displaced },
          zones: zonesFromIndices({ length: n, zeroEnd: ptr, oneEnd: ptr }),
          focus: i,
          partner: ptr,
          pointers: [
            { key: 'i', index: i },
            { key: 'ptr', index: ptr }
          ],
          arrow: { from: i, to: ptr, text: `0 → [${ptr}]` },
          notes: ['0 区扩展'],
          metrics: metrics('第一轮·找 0', ptr, i)
        });
      }

      ptr += 1;
      push({
        title: `ptr 右移：${ptr}`,
        operation: 'move',
        narration: `0 已就位，已确认的 0 区变成 [0, ${ptr})。`,
        anchorIds: ['movePtr'],
        variables: { n, ptr, i },
        zones: zonesFromIndices({ length: n, zeroEnd: ptr, oneEnd: ptr }),
        focus: i,
        pointers: [
          { key: 'i', index: i },
          { key: 'ptr', index: ptr, hint: '0 区右边界' }
        ],
        metrics: metrics('第一轮·找 0', ptr, i)
      });
    }
  }

  const zeroCount = ptr;
  push({
    title: '第一轮完成：0 全部在前',
    operation: 'move',
    narration: `[0, ${ptr}) 已全是 0；第二轮从 ptr = ${ptr} 开始，只找 1。`,
    anchorIds: ['checkOne'],
    variables: { n, ptr, phase: '第二轮' },
    pointers: [{ key: 'ptr', index: Math.min(ptr, n - 1), hint: '1 区起点' }],
    zones: zonesFromIndices({ length: n, zeroEnd: zeroCount, oneEnd: ptr }),
    notes: [`0 区 = [0, ${zeroCount})`],
    metrics: metrics('第二轮·找 1', ptr, null)
  });

  for (let i = ptr; i < n; i++) {
    push({
      title: `第二轮：检查 nums[${i}] = ${nums[i]}`,
      operation: 'compare',
      narration:
        nums[i] === 1
          ? `nums[${i}] = 1，应放到 1 区末尾 ptr = ${ptr}。`
          : `nums[${i}] = ${nums[i]} 不是 1，不交换；剩下的 2 自动留在右侧。`,
      anchorIds: ['checkOne'],
      variables: { n, ptr, i, 'nums[i]': nums[i] },
      zones: zonesFromIndices({ length: n, zeroEnd: zeroCount, oneEnd: ptr }),
      focus: i,
      pointers: [
        { key: 'i', index: i },
        { key: 'ptr', index: ptr, hint: '1 区右边界' }
      ],
      notes: [`[0, ${ptr}) 含全部 0 和已放好的 1`],
      metrics: metrics('第二轮·找 1', ptr, i)
    });

    if (nums[i] === 1) {
      if (i !== ptr) {
        const displaced = nums[ptr];
        [nums[i], nums[ptr]] = [nums[ptr], nums[i]];
        push({
          title: `交换 nums[${i}] 与 nums[${ptr}]`,
          operation: 'swap',
          narration: `1 换到 ptr = ${ptr}，${displaced} 被挤到 ${i}（它只可能是 2）。`,
          anchorIds: ['swapOne'],
          variables: { n, ptr, i, 被换出的值: displaced },
          zones: zonesFromIndices({ length: n, zeroEnd: zeroCount, oneEnd: ptr }),
          focus: i,
          partner: ptr,
          pointers: [
            { key: 'i', index: i },
            { key: 'ptr', index: ptr }
          ],
          arrow: { from: i, to: ptr, text: `1 → [${ptr}]` },
          notes: ['1 区扩展'],
          metrics: metrics('第二轮·找 1', ptr, i)
        });
      }

      ptr += 1;
      push({
        title: `ptr 右移：${ptr}`,
        operation: 'move',
        narration: `1 已就位，[0, ${ptr}) 现在全是 0 和 1。`,
        anchorIds: ['movePtrTwo'],
        variables: { n, ptr, i },
        zones: zonesFromIndices({ length: n, zeroEnd: zeroCount, oneEnd: ptr }),
        focus: i,
        pointers: [
          { key: 'i', index: i },
          { key: 'ptr', index: ptr, hint: '1 区右边界' }
        ],
        metrics: metrics('第二轮·找 1', ptr, i)
      });
    }
  }

  push({
    title: '排序完成',
    operation: 'done',
    narration: `前 ${ptr} 个位置是 0 和 1，其余 ${n - ptr} 个全是 2；数组已按红、白、蓝三段排好。`,
    anchorIds: ['done'],
    variables: { n, ptr },
    zones: zonesFromIndices({ length: n, zeroEnd: zeroCount, oneEnd: ptr }),
    pointers: [{ key: 'ptr', index: Math.max(0, Math.min(ptr, n - 1)), hint: '0/1 区总边界' }],
    final: true,
    notes: ['排序完成'],
    metrics: [
      { label: '0 和 1 的个数', value: ptr },
      { label: '2 的个数', value: n - ptr }
    ]
  });

  return assembleSteps(drafts);
}
