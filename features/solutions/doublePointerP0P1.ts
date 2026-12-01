import type { AlgorithmStep, CodeArtifact, Language } from '../../types';
import { assembleSteps, zonesFromIndices, type StepDraft } from './stepUtils';

const CODE: Record<Language, string> = {
  java: `class Solution {
  public void sortColors(int[] nums) {
    int n = nums.length;
    int p0 = 0, p1 = 0;
    for (int i = 0; i < n; i++) {
      if (nums[i] == 1) {
        swap(nums, i, p1);
        p1++;
      } else if (nums[i] == 0) {
        swap(nums, i, p0);
        if (p0 < p1) swap(nums, i, p1);
        p0++;
        p1++;
      }
    }
  }
}`,
  python: `class Solution:
    def sortColors(self, nums):
        n = len(nums)
        p0 = p1 = 0
        for i in range(n):
            if nums[i] == 1:
                nums[i], nums[p1] = nums[p1], nums[i]
                p1 += 1
            elif nums[i] == 0:
                nums[i], nums[p0] = nums[p0], nums[i]
                if p0 < p1:
                    nums[i], nums[p1] = nums[p1], nums[i]
                p0 += 1
                p1 += 1`,
  go: `func sortColors(nums []int) {
	n := len(nums)
	p0, p1 := 0, 0
	for i := 0; i < n; i++ {
		if nums[i] == 1 {
			nums[i], nums[p1] = nums[p1], nums[i]
			p1++
		} else if nums[i] == 0 {
			nums[i], nums[p0] = nums[p0], nums[i]
			if p0 < p1 {
				nums[i], nums[p1] = nums[p1], nums[i]
			}
			p0++
			p1++
		}
	}
}`,
  javascript: `function sortColors(nums) {
  const n = nums.length;
  let p0 = 0, p1 = 0;
  for (let i = 0; i < n; i++) {
    if (nums[i] === 1) {
      [nums[i], nums[p1]] = [nums[p1], nums[i]];
      p1++;
    } else if (nums[i] === 0) {
      [nums[i], nums[p0]] = [nums[p0], nums[i]];
      if (p0 < p1) [nums[i], nums[p1]] = [nums[p1], nums[i]];
      p0++;
      p1++;
    }
  }
}`
};

const ANCHORS: Record<Language, Record<string, number[]>> = {
  java: {
    init: [3, 4],
    checkOne: [5, 6],
    swapOne: [7],
    moveOne: [8],
    checkZero: [9],
    checkTwo: [9],
    swapZero: [10],
    secondSwap: [11],
    moveBoth: [12, 13],
    done: [16]
  },
  python: {
    init: [3, 4],
    checkOne: [5, 6],
    swapOne: [7],
    moveOne: [8],
    checkZero: [9],
    checkTwo: [9],
    swapZero: [10],
    secondSwap: [11, 12],
    moveBoth: [13, 14],
    done: [14]
  },
  go: {
    init: [2, 3],
    checkOne: [4, 5],
    swapOne: [6],
    moveOne: [7],
    checkZero: [8],
    checkTwo: [8],
    swapZero: [9],
    secondSwap: [10, 11],
    moveBoth: [13, 14],
    done: [16]
  },
  javascript: {
    init: [3],
    checkOne: [4, 5],
    swapOne: [6],
    moveOne: [7],
    checkZero: [8],
    checkTwo: [8],
    swapZero: [9],
    secondSwap: [10],
    moveBoth: [11, 12],
    done: [14]
  }
};

export function buildDoublePointerP0P1Codes(): Record<Language, CodeArtifact> {
  return {
    java: { language: 'java', code: CODE.java, anchorLineMap: ANCHORS.java },
    python: { language: 'python', code: CODE.python, anchorLineMap: ANCHORS.python },
    go: { language: 'go', code: CODE.go, anchorLineMap: ANCHORS.go },
    javascript: { language: 'javascript', code: CODE.javascript, anchorLineMap: ANCHORS.javascript }
  };
}

function metrics(p0: number, p1: number, i: number | null) {
  return [
    { label: 'p0', value: p0 },
    { label: 'p1', value: p1 },
    { label: i === null ? '下一步' : 'i', value: i === null ? '从 0 开始' : i }
  ];
}

/**
 * 双指针 (p0, p1)：一次扫描维护 0 区 [0, p0) 与 1 区 [p0, p1)。
 * 0 的关键：把 nums[i] 换到 p0 时，若 p0 < p1，被挤出的是一个 1，
 * 必须再换到 p1，否则 1 区会被撕开一个洞。
 */
export function buildDoublePointerP0P1Steps(input: number[]): AlgorithmStep[] {
  const nums = [...input];
  const n = nums.length;
  const drafts: StepDraft[] = [];
  let p0 = 0;
  let p1 = 0;

  const push = (draft: Omit<StepDraft, 'nums'>) => {
    drafts.push({ ...draft, nums: [...nums] });
  };

  push({
    title: '初始化：p0 与 p1 都从 0 开始',
    operation: 'init',
    narration: `[0, p0) 放 0，[p0, p1) 放 1；两段初始都为空，扫描指针 i 从左向右。`,
    anchorIds: ['init'],
    variables: { n, p0: 0, p1: 0 },
    zones: zonesFromIndices({ length: n, zeroEnd: 0, oneEnd: 0 }),
    focus: 0,
    pointers: [
      { key: 'p0', index: 0, hint: '0 区右边界' },
      { key: 'p1', index: 0, hint: '1 区右边界' }
    ],
    notes: ['一次扫描', '两段已确认区'],
    metrics: metrics(0, 0, null)
  });

  for (let i = 0; i < n; i++) {
    push({
      title: `检查 nums[${i}] = ${nums[i]}`,
      operation: 'compare',
      narration:
        nums[i] === 2
          ? `nums[${i}] = 2 暂时不处理，留在右侧未处理区，等后续 0 的交换把它挤走。`
          : nums[i] === 1
            ? `nums[${i}] = 1，应接到 1 区末尾 p1 = ${p1}。`
            : `nums[${i}] = 0，应放到 0 区末尾 p0 = ${p0}；若 p0 < p1，还要再处理被挤出的 1。`,
      anchorIds: [nums[i] === 1 ? 'checkOne' : nums[i] === 2 ? 'checkTwo' : 'checkZero'],
      variables: { n, p0, p1, i, 'nums[i]': nums[i] },
      zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p1 }),
      focus: i,
      pointers: [
        { key: 'i', index: i, hint: '检查位置' },
        { key: 'p0', index: p0, hint: '0 区右边界' },
        { key: 'p1', index: p1, hint: '1 区右边界' }
      ],
      notes: [`[0,${p0}) 是 0，[${p0},${p1}) 是 1`],
      metrics: metrics(p0, p1, i)
    });

    if (nums[i] === 1) {
      if (i !== p1) {
        const displaced = nums[p1];
        [nums[i], nums[p1]] = [nums[p1], nums[i]];
        push({
          title: `交换 nums[${i}] 与 nums[${p1}]`,
          operation: 'swap',
          narration: `1 换到 p1 = ${p1}，${displaced} 被挤到 ${i}；1 区向右扩展一格。`,
          anchorIds: ['swapOne'],
          variables: { n, p0, p1, i, 被换出的值: displaced },
          zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p1 }),
          focus: i,
          partner: p1,
          pointers: [
            { key: 'i', index: i },
            { key: 'p0', index: p0 },
            { key: 'p1', index: p1 }
          ],
          arrow: { from: i, to: p1, text: `1 → [${p1}]` },
          notes: ['1 区扩展'],
          metrics: metrics(p0, p1, i)
        });
      }

      p1 += 1;
      push({
        title: `p1 右移：${p1}`,
        operation: 'move',
        narration: `[${p0}, ${p1}) 现在全是 1。`,
        anchorIds: ['moveOne'],
        variables: { n, p0, p1, i },
        zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p1 }),
        focus: i,
        pointers: [
          { key: 'i', index: i },
          { key: 'p0', index: p0 },
          { key: 'p1', index: p1, hint: '1 区右边界' }
        ],
        metrics: metrics(p0, p1, i)
      });
    } else if (nums[i] === 0) {
      if (i !== p0) {
        const displaced = nums[p0];
        [nums[i], nums[p0]] = [nums[p0], nums[i]];
        push({
          title: `交换 nums[${i}] 与 nums[${p0}]`,
          operation: 'swap',
          narration: `0 换到 p0 = ${p0}，${displaced} 被挤到 ${i}；如果它来自 1 区，下一步还要再换一次。`,
          anchorIds: ['swapZero'],
          variables: { n, p0, p1, i, 被换出的值: displaced },
          zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p1 }),
          focus: i,
          partner: p0,
          pointers: [
            { key: 'i', index: i },
            { key: 'p0', index: p0 },
            { key: 'p1', index: p1 }
          ],
          arrow: { from: i, to: p0, text: `0 → [${p0}]` },
          notes: ['0 区扩展'],
          metrics: metrics(p0, p1, i)
        });
      }

      if (p0 < p1) {
        const secondValue = nums[i];
        [nums[i], nums[p1]] = [nums[p1], nums[i]];
        push({
          title: `p0(${p0}) < p1(${p1})：把被挤出的 1 移到 p1`,
          operation: 'swap',
          narration: `刚才的交换把 1 区第一个元素 ${secondValue} 挤到了 ${i}；再换到 p1 = ${p1}，1 区重新连续。`,
          anchorIds: ['secondSwap'],
          variables: { n, p0, p1, i, 被挤出的值: secondValue, 'p0 < p1': true },
          zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p1 }),
          focus: i,
          partner: p1,
          pointers: [
            { key: 'i', index: i },
            { key: 'p0', index: p0 },
            { key: 'p1', index: p1 }
          ],
          arrow: { from: i, to: p1, text: `1 → [${p1}]` },
          notes: ['修复 1 区'],
          metrics: metrics(p0, p1, i)
        });
      }

      p0 += 1;
      p1 += 1;
      push({
        title: `p0、p1 同时右移：p0 = ${p0}，p1 = ${p1}`,
        operation: 'move',
        narration: `0 区扩到 [0, ${p0})，1 区扩到 [${p0}, ${p1})。`,
        anchorIds: ['moveBoth'],
        variables: { n, p0, p1, i },
        zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p1 }),
        focus: i,
        pointers: [
          { key: 'i', index: i },
          { key: 'p0', index: p0, hint: '0 区右边界' },
          { key: 'p1', index: p1, hint: '1 区右边界' }
        ],
        metrics: metrics(p0, p1, i)
      });
    }
  }

  push({
    title: '排序完成',
    operation: 'done',
    narration: `扫描结束：[0, ${p0}) 是 0，[${p0}, ${p1}) 是 1，其余全是 2；三段都连续。`,
    anchorIds: ['done'],
    variables: { n, p0, p1 },
    zones: zonesFromIndices({ length: n, zeroEnd: p0, oneEnd: p1 }),
    pointers: [
      { key: 'p0', index: Math.max(0, Math.min(p0, n - 1)), hint: '0 区右边界' },
      { key: 'p1', index: Math.max(0, Math.min(p1, n - 1)), hint: '0/1 分界' }
    ],
    final: true,
    notes: ['排序完成'],
    metrics: [
      { label: '0 的个数', value: p0 },
      { label: '1 的个数', value: p1 - p0 },
      { label: '2 的个数', value: n - p1 }
    ]
  });

  return assembleSteps(drafts);
}
