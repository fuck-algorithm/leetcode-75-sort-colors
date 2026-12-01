import type { AlgorithmStep, CodeArtifact, Language } from '../../types';
import { assembleSteps, zonesFromIndices, type StepDraft } from './stepUtils';

const CODE: Record<Language, string> = {
  java: `class Solution {
  public void sortColors(int[] nums) {
    int p0 = 0, p2 = nums.length - 1;
    for (int i = 0; i <= p2; i++) {
      while (i <= p2 && nums[i] == 2) {
        swap(nums, i, p2);
        p2--;
      }
      if (i <= p2 && nums[i] == 0) {
        swap(nums, i, p0);
        p0++;
      }
    }
  }
}`,
  python: `class Solution:
    def sortColors(self, nums):
        p0, p2 = 0, len(nums) - 1
        i = 0
        while i <= p2:
            while i <= p2 and nums[i] == 2:
                nums[i], nums[p2] = nums[p2], nums[i]
                p2 -= 1
            if i <= p2 and nums[i] == 0:
                nums[i], nums[p0] = nums[p0], nums[i]
                p0 += 1
            i += 1`,
  go: `func sortColors(nums []int) {
	p0, p2 := 0, len(nums)-1
	for i := 0; i <= p2; i++ {
		for i <= p2 && nums[i] == 2 {
			nums[i], nums[p2] = nums[p2], nums[i]
			p2--
		}
		if i <= p2 && nums[i] == 0 {
			nums[i], nums[p0] = nums[p0], nums[i]
			p0++
		}
	}
}`,
  javascript: `function sortColors(nums) {
  let p0 = 0, p2 = nums.length - 1;
  for (let i = 0; i <= p2; i++) {
    while (i <= p2 && nums[i] === 2) {
      [nums[i], nums[p2]] = [nums[p2], nums[i]];
      p2--;
    }
    if (i <= p2 && nums[i] === 0) {
      [nums[i], nums[p0]] = [nums[p0], nums[i]];
      p0++;
    }
  }
}`
};

const ANCHORS: Record<Language, Record<string, number[]>> = {
  java: {
    init: [3],
    check: [4],
    checkTwo: [5],
    swapTwo: [6],
    moveTwo: [7],
    checkZero: [9],
    swapZero: [10],
    moveZero: [11],
    iterate: [4],
    done: [14]
  },
  python: {
    init: [3, 4],
    check: [5],
    checkTwo: [6],
    swapTwo: [7],
    moveTwo: [8],
    checkZero: [9],
    swapZero: [10],
    moveZero: [11],
    iterate: [12],
    done: [12]
  },
  go: {
    init: [2],
    check: [3],
    checkTwo: [4],
    swapTwo: [5],
    moveTwo: [6],
    checkZero: [8],
    swapZero: [9],
    moveZero: [10],
    iterate: [3],
    done: [12]
  },
  javascript: {
    init: [2],
    check: [3],
    checkTwo: [4],
    swapTwo: [5],
    moveTwo: [6],
    checkZero: [8],
    swapZero: [9],
    moveZero: [10],
    iterate: [3],
    done: [12]
  }
};

export function buildDoublePointerP0P2Codes(): Record<Language, CodeArtifact> {
  return {
    java: { language: 'java', code: CODE.java, anchorLineMap: ANCHORS.java },
    python: { language: 'python', code: CODE.python, anchorLineMap: ANCHORS.python },
    go: { language: 'go', code: CODE.go, anchorLineMap: ANCHORS.go },
    javascript: { language: 'javascript', code: CODE.javascript, anchorLineMap: ANCHORS.javascript }
  };
}

function metrics(p0: number, p2: number, i: number) {
  return [
    { label: 'p0', value: p0 },
    { label: 'p2', value: p2 },
    { label: 'i', value: i }
  ];
}

/**
 * 双指针 (p0, p2)：荷兰国旗。左侧 [0, p0) 是 0，右侧 (p2, n) 是 2，i 从左向右。
 * 关键：换进来的值还没检查，必须原地重查；只有确认不是 2 才能 i++。
 */
export function buildDoublePointerP0P2Steps(input: number[]): AlgorithmStep[] {
  const nums = [...input];
  const n = nums.length;
  const drafts: StepDraft[] = [];
  let p0 = 0;
  let p2 = n - 1;
  let i = 0;

  const push = (draft: Omit<StepDraft, 'nums'>) => {
    drafts.push({ ...draft, nums: [...nums] });
  };

  push({
    title: '初始化：p0 在最左、p2 在最右',
    operation: 'init',
    narration: `[0, p0) 放 0，(p2, n) 放 2；中间 [p0, p2] 尚未检查，i 从左向右。`,
    anchorIds: ['init'],
    variables: { n, p0: 0, p2: n - 1, i: 0 },
    zones: zonesFromIndices({ length: n, zeroEnd: 0, oneEnd: 0, twoStart: n }),
    focus: 0,
    pointers: [
      { key: 'i', index: 0, hint: '检查位置' },
      { key: 'p0', index: 0, hint: '0 区右边界' },
      { key: 'p2', index: n - 1, hint: '2 区左边界' }
    ],
    notes: ['一次扫描', '两端收缩'],
    metrics: metrics(0, n - 1, 0)
  });

  while (i <= p2) {
    push({
      title: `检查 nums[${i}] = ${nums[i]}`,
      operation: 'compare',
      narration:
        nums[i] === 2
          ? `nums[${i}] = 2，应换到右端 (${p2}, ${n}) 之外；换进来的新值还得原地重查。`
          : nums[i] === 0
            ? `nums[${i}] = 0，应换到左端 0 区末尾 p0 = ${p0}。`
            : `nums[${i}] = 1，属于中间区，留在原位，i 前进。`,
      anchorIds: ['check'],
      variables: { n, p0, p2, i, 'nums[i]': nums[i] },
      zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
      focus: i,
      pointers: [
        { key: 'i', index: i },
        { key: 'p0', index: p0 },
        { key: 'p2', index: p2 }
      ],
      notes: [`[0,${p0}) 是 0，(${p2},${n}) 是 2`],
      metrics: metrics(p0, p2, i)
    });

    // 连续的 2 一次又一次换到右端
    while (i <= p2 && nums[i] === 2) {
      push({
        title: `nums[${i}] = 2：换到右端`,
        operation: 'compare',
        narration: `${p2} 右侧已是 2 区；把 2 换过去，然后把 p2 左移。`,
        anchorIds: ['checkTwo'],
        variables: { n, p0, p2, i, 'nums[i]': nums[i] },
        zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
        focus: i,
        partner: p2,
        pointers: [
          { key: 'i', index: i },
          { key: 'p0', index: p0 },
          { key: 'p2', index: p2 }
        ],
        notes: ['2 区左移'],
        metrics: metrics(p0, p2, i)
      });

      const displaced = nums[p2];
      [nums[i], nums[p2]] = [nums[p2], nums[i]];
      push({
        title: `交换 nums[${i}] 与 nums[${p2}]`,
        operation: 'swap',
        narration: `2 落到 ${p2}；换回来的 ${displaced} 还没检查，i 先不动。`,
        anchorIds: ['swapTwo'],
        variables: { n, p0, p2, i, 换回来的值: displaced },
        zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
        focus: i,
        partner: p2,
        pointers: [
          { key: 'i', index: i },
          { key: 'p0', index: p0 },
          { key: 'p2', index: p2 }
        ],
        arrow: { from: i, to: p2, text: `2 → [${p2}]` },
        notes: ['原地重查'],
        metrics: metrics(p0, p2, i)
      });

      p2 -= 1;
      push({
        title: `p2 左移：${p2}`,
        operation: 'move',
        narration: `2 区扩到 (${p2}, ${n})；i 原位不动，接下来重查换回来的 ${nums[i] ?? '—'}。`,
        anchorIds: ['moveTwo'],
        variables: { n, p0, p2, i },
        zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
        focus: i,
        pointers: [
          { key: 'i', index: i },
          { key: 'p0', index: p0 },
          { key: 'p2', index: Math.max(0, p2) }
        ],
        metrics: metrics(p0, p2, i)
      });
    }

    if (i > p2) {
      break;
    }

    if (nums[i] === 0) {
      if (i !== p0) {
        const displaced = nums[p0];
        [nums[i], nums[p0]] = [nums[p0], nums[i]];
        push({
          title: `交换 nums[${i}] 与 nums[${p0}]`,
          operation: 'swap',
          narration: `0 换到 p0 = ${p0}；${displaced} 被挤到 ${i}，它只可能是 1 或已检查过的值。`,
          anchorIds: ['swapZero'],
          variables: { n, p0, p2, i, 被换出的值: displaced },
          zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
          focus: i,
          partner: p0,
          pointers: [
            { key: 'i', index: i },
            { key: 'p0', index: p0 },
            { key: 'p2', index: p2 }
          ],
          arrow: { from: i, to: p0, text: `0 → [${p0}]` },
          notes: ['0 区扩展'],
          metrics: metrics(p0, p2, i)
        });
      }

      p0 += 1;
      push({
        title: `p0 右移：${p0}`,
        operation: 'move',
        narration: `0 区扩到 [0, ${p0})。`,
        anchorIds: ['moveZero'],
        variables: { n, p0, p2, i },
        zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
        focus: i,
        pointers: [
          { key: 'i', index: i },
          { key: 'p0', index: Math.min(p0, n - 1) },
          { key: 'p2', index: p2 }
        ],
        metrics: metrics(p0, p2, i)
      });
    } else {
      push({
        title: `nums[${i}] = 1：留在中间区`,
        operation: 'move',
        narration: `1 只需留在原位；i 前进后可视为中间已检查区的一员。`,
        anchorIds: ['iterate'],
        variables: { n, p0, p2, i },
        zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
        focus: i,
        pointers: [
          { key: 'i', index: i },
          { key: 'p0', index: p0 },
          { key: 'p2', index: p2 }
        ],
        metrics: metrics(p0, p2, i)
      });
    }

    i += 1;
  }

  push({
    title: '排序完成：i 越过 p2',
    operation: 'done',
    narration: `i = ${i} 已越过 p2 = ${p2}；未处理区为空，左 0、中 1、右 2 全部就位。`,
    anchorIds: ['done'],
    variables: { n, p0, p2, i },
    zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p0, twoStart: p2 + 1 }),
    pointers: [
      { key: 'p0', index: Math.max(0, Math.min(p0, n - 1)), hint: '0 区右边界' },
      { key: 'p2', index: Math.max(0, Math.min(p2, n - 1)), hint: '2 区左边界' }
    ],
    final: true,
    notes: ['排序完成'],
    metrics: [
      { label: '0 的个数', value: p0 },
      { label: '2 的个数', value: Math.max(0, n - p2 - 1) },
      { label: '1 的个数', value: Math.max(0, p2 - p0 + 1) }
    ]
  });

  return assembleSteps(drafts);
}
