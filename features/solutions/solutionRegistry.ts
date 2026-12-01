import type { AlgorithmStep, SolutionDefinition } from '../../types';
import { COLOR_SAMPLES, generateRandomColors, parseColorsInput } from './colorsInput';
import { buildDoublePointerP0P1Codes, buildDoublePointerP0P1Steps } from './doublePointerP0P1';
import { buildDoublePointerP0P2Codes, buildDoublePointerP0P2Steps } from './doublePointerP0P2';
import { buildSinglePointerCodes, buildSinglePointerSteps } from './singlePointer';

const DEFAULT_INPUT = [2, 0, 2, 1, 1, 0];

/**
 * 解法注册表：每种解法都有独立的步骤序列、代码锚点与画布帧。
 * 步骤在注册时一次性算完，播放器只负责重放快照（不在 UI 里跑算法）。
 */
export function createSolutionRegistry(): SolutionDefinition[] {
  return [
    {
      id: 'single-pointer',
      name: '单指针（两轮扫描）',
      thought: `## 单指针法：两次遍历

**核心思想**：用一个指针 ptr 表示“已确认区”的右边界。第一轮把所有 0 换到头部，
第二轮从 ptr 开始把所有 1 接到 0 之后，剩下的自然全是 2。

- 第一轮：遇到 0 与 nums[ptr] 交换，ptr++
- 第二轮：从 ptr 开始，遇到 1 与 nums[ptr] 交换，ptr++

**时间复杂度** O(n)：每个元素最多检查两次；
**空间复杂度** O(1)：只用了 ptr 与交换临时量。`,
      samples: COLOR_SAMPLES,
      codes: buildSinglePointerCodes(),
      steps: buildSinglePointerSteps(DEFAULT_INPUT),
      validateInput: parseColorsInput,
      generateRandom: generateRandomColors
    },
    {
      id: 'double-pointer-p0p1',
      name: '双指针 (p0, p1)',
      thought: `## 双指针 (p0, p1)：一次扫描

用两段已确认区：[0, p0) 全是 0，[p0, p1) 全是 1。

- 遇到 1：与 nums[p1] 交换，p1++
- 遇到 0：与 nums[p0] 交换；如果 p0 < p1，这次交换会把一个 1 挤到 i，
  必须再把它换到 p1，然后 p0++、p1++
- 遇到 2：不处理，自然留在右侧

难点在于“p0 < p1 时的第二次交换”——少了它，1 区会被撕开一个洞。

**时间复杂度** O(n)；**空间复杂度** O(1)。`,
      samples: COLOR_SAMPLES,
      codes: buildDoublePointerP0P1Codes(),
      steps: buildDoublePointerP0P1Steps(DEFAULT_INPUT),
      validateInput: parseColorsInput,
      generateRandom: generateRandomColors
    },
    {
      id: 'double-pointer-p0p2',
      name: '双指针 (p0, p2)',
      thought: `## 双指针 (p0, p2)：荷兰国旗

Dijkstra 的经典解法，从两端向中间收缩：
[0, p0) 放 0，(p2, n) 放 2，中间 [p0, p2] 待检查。

- 遇到 2：与 nums[p2] 交换并 p2--；换回来的值还没检查，i 不能前进，
  必须原地重查（所以用 while 连续处理 2）
- 遇到 0：与 nums[p0] 交换，p0++，然后 i++
- 遇到 1：留在原位，i++

终止条件是 i > p2：右侧全是已确认的 2。

**时间复杂度** O(n)；**空间复杂度** O(1)。`,
      samples: COLOR_SAMPLES,
      codes: buildDoublePointerP0P2Codes(),
      steps: buildDoublePointerP0P2Steps(DEFAULT_INPUT),
      validateInput: parseColorsInput,
      generateRandom: generateRandomColors
    }
  ];
}

const STEP_BUILDERS: Record<string, (nums: number[]) => AlgorithmStep[]> = {
  'single-pointer': buildSinglePointerSteps,
  'double-pointer-p0p1': buildDoublePointerP0P1Steps,
  'double-pointer-p0p2': buildDoublePointerP0P2Steps
};

/** 输入变化后按解法重新生成步骤（纯函数，播放器只重放快照）。 */
export function buildStepsFor(solutionId: string, nums: number[]): AlgorithmStep[] {
  const builder = STEP_BUILDERS[solutionId];
  return builder ? builder(nums) : [];
}
