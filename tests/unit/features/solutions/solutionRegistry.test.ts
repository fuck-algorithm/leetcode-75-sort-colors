import { describe, expect, it } from 'vitest';
import {
  COLOR_SAMPLES,
  generateRandomColors,
  parseColorsInput
} from '../../../../features/solutions/colorsInput';
import {
  buildStepsFor,
  createSolutionRegistry
} from '../../../../features/solutions/solutionRegistry';

// 注册表里每种解法都直接暴露 validateInput，这里逐一取出来做正/负向断言（AC-022）。
function validators() {
  return createSolutionRegistry().map((solution) => ({ id: solution.id, validateInput: solution.validateInput }));
}

const ALGORITHMS = ['single-pointer', 'double-pointer-p0p1', 'double-pointer-p0p2'];
const INPUTS = [[], [0], [2, 0, 1], [2, 0, 2, 1, 1, 0], [1, 2, 0, 2, 0, 1, 1], [0, 0, 0], [2, 2, 2]];

describe('parseColorsInput', () => {
  it('accepts bracket, comma and space separated input', () => {
    expect(parseColorsInput('[2,0,2,1,1,0]').parsed).toEqual([2, 0, 2, 1, 1, 0]);
    expect(parseColorsInput('2,0,1').parsed).toEqual([2, 0, 1]);
    expect(parseColorsInput('2 0 1').parsed).toEqual([2, 0, 1]);
  });

  it('rejects empty, non-integer and out-of-range values', () => {
    expect(parseColorsInput('').valid).toBe(false);
    expect(parseColorsInput('[]').valid).toBe(false);
    expect(parseColorsInput('[2,0,x]').valid).toBe(false);
    expect(parseColorsInput('[2,5,1]').valid).toBe(false);
    expect(parseColorsInput('[2,1.5,1]').valid).toBe(false);
  });

  it('caps the length at 300 items', () => {
    const tooLong = `[${Array.from({ length: 301 }, () => 0).join(',')}]`;
    expect(parseColorsInput(tooLong).valid).toBe(false);
  });

  it('keeps the declared samples valid', () => {
    for (const sample of COLOR_SAMPLES) {
      expect(parseColorsInput(sample.value).valid).toBe(true);
    }
  });

  it('random data is always valid and inside 5..12 items', () => {
    for (let round = 0; round < 50; round += 1) {
      const raw = generateRandomColors();
      const result = parseColorsInput(raw);
      expect(result.valid).toBe(true);
      const parsed = result.parsed as number[];
      expect(parsed.length).toBeGreaterThanOrEqual(5);
      expect(parsed.length).toBeLessThanOrEqual(12);
    }
  });
});

describe('validateInput per solution', () => {
  it('accepts legal arrays for every registered solution', () => {
    for (const { id, validateInput } of validators()) {
      expect(validateInput('[2,0,2,1,1,0]'), `${id} 应接受合法输入`).toEqual({
        valid: true,
        parsed: [2, 0, 2, 1, 1, 0]
      });
    }
  });

  it('rejects illegal arrays for every registered solution', () => {
    const bad = ['', '[]', '[2,0,x]', '[2,3,1]', '[2,0.5,1]'];
    for (const { id, validateInput } of validators()) {
      for (const raw of bad) {
        const result = validateInput(raw);
        expect(result.valid, `${id} 应拒绝 ${raw}`).toBe(false);
        expect(result.error).toBeTruthy();
      }
    }
  });

  it('generateRandom output passes validateInput for every solution', () => {
    for (const solution of createSolutionRegistry()) {
      for (let round = 0; round < 20; round += 1) {
        expect(solution.validateInput(solution.generateRandom()).valid).toBe(true);
      }
    }
  });
});

describe('solution registry', () => {
  const registry = createSolutionRegistry();

  it('registers the three intended solutions with distinct ids', () => {
    expect(registry.map((solution) => solution.id)).toEqual(ALGORITHMS);
    expect(registry.map((solution) => solution.name)).toEqual([
      '单指针（两轮扫描）',
      '双指针 (p0, p1)',
      '双指针 (p0, p2)'
    ]);
  });

  it('every solution ships all four language artifacts with anchors resolving to real lines', () => {
    for (const solution of registry) {
      for (const language of ['java', 'python', 'go', 'javascript'] as const) {
        const artifact = solution.codes[language];
        expect(artifact.code.trim().length).toBeGreaterThan(20);
        const lineCount = artifact.code.split('\n').length;
        expect(Object.keys(artifact.anchorLineMap).length).toBeGreaterThan(3);
        for (const lines of Object.values(artifact.anchorLineMap)) {
          for (const line of lines) {
            expect(line).toBeGreaterThanOrEqual(1);
            expect(line).toBeLessThanOrEqual(lineCount);
          }
        }
      }
    }
  });

  it('every step referenced by an anchor exists in every language', () => {
    for (const solution of registry) {
      for (const step of solution.steps) {
        for (const anchor of step.binding.anchorIds) {
          for (const language of ['java', 'python', 'go', 'javascript'] as const) {
            const lines = solution.codes[language].anchorLineMap[anchor];
            expect(lines, `${solution.id}/${language} 缺少 anchor ${anchor}`).toBeTruthy();
            expect(lines.length).toBeGreaterThan(0);
          }
        }
      }
    }
  });
});

describe('step generation', () => {
  it('sorts every input for every solution and never mutates the input', () => {
    for (const id of ALGORITHMS) {
      for (const input of INPUTS) {
        const original = [...input];
        const steps = buildStepsFor(id, input);
        expect(steps.length).toBeGreaterThan(0);
        expect(steps.at(-1)?.frame.nodes.map((node) => Number(node.label))).toEqual(
          [...input].sort((a, b) => a - b)
        );
        expect(input).toEqual(original);
      }
    }
  });

  it('every step carries an operation, a narration and at least one anchor', () => {
    for (const id of ALGORITHMS) {
      const steps = buildStepsFor(id, [2, 0, 2, 1, 1, 0]);
      for (const step of steps) {
        expect(step.operation).toBeTruthy();
        expect((step.narration ?? '').length).toBeGreaterThan(8);
        expect(step.binding.anchorIds.length).toBeGreaterThan(0);
      }
      const narrations = steps.map((step) => step.narration);
      for (let index = 1; index < narrations.length; index += 1) {
        expect(narrations[index]).not.toBe(narrations[index - 1]);
      }
    }
  });

  it('keeps stable node ids and positional geometry across steps', () => {
    for (const id of ALGORITHMS) {
      const steps = buildStepsFor(id, [2, 0, 2, 1, 1, 0]);
      const positions = new Map<string, number>();
      for (const step of steps) {
        const ids = step.frame.nodes.map((node) => node.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const node of step.frame.nodes) {
          const previous = positions.get(node.id);
          if (previous !== undefined) {
            expect(node.x).toBe(previous);
          }
          positions.set(node.id, node.x);
        }
      }
    }
  });

  it('limits each frame to a single current focus', () => {
    for (const id of ALGORITHMS) {
      for (const step of buildStepsFor(id, [2, 0, 2, 1, 1, 0])) {
        const current = step.frame.nodes.filter((node) => node.status === 'current');
        expect(current.length).toBeLessThanOrEqual(1);
        const compare = step.frame.nodes.filter((node) => node.status === 'compare');
        expect(compare.length).toBeLessThanOrEqual(2);
      }
    }
  });

  it('p0/p2 rechecks the value swapped in from the right', () => {
    const steps = buildStepsFor('double-pointer-p0p2', [2, 0, 1]);
    const rechecks = steps.filter((step) => step.narration?.includes('还没检查'));
    expect(rechecks.length).toBeGreaterThan(0);
  });

  it('final frames mark the whole array done', () => {
    for (const id of ALGORITHMS) {
      const final = buildStepsFor(id, [2, 0, 2, 1, 1, 0]).at(-1)!;
      expect(final.operation).toBe('done');
      expect(final.frame.nodes.every((node) => node.status === 'done')).toBe(true);
    }
  });

  it('handles empty input without producing a broken frame', () => {
    for (const id of ALGORITHMS) {
      for (const step of buildStepsFor(id, [])) {
        expect(step.frame.nodes.length).toBe(0);
        expect(step.frame.pointers?.length ?? 0).toBe(0);
      }
    }
  });
});
