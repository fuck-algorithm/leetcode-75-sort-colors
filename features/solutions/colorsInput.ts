import type { InputValidationResult, InputSample } from '../../types';

const MAX_LENGTH = 300;

/** 解析 [2,0,2,1,1,0]、2,0,1、2 0 1 三种写法，只接受 0/1/2。 */
export function parseColorsInput(raw: string): InputValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: '请输入数组，例如 [2,0,2,1,1,0]' };
  }

  let tokens: string[];
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) {
      return { valid: false, error: '数组不能为空' };
    }
    tokens = inner.split(',');
  } else if (trimmed.includes(',')) {
    tokens = trimmed.split(',');
  } else {
    tokens = trimmed.split(/\s+/);
  }

  if (tokens.length > MAX_LENGTH) {
    return { valid: false, error: `数组长度不能超过 ${MAX_LENGTH}` };
  }

  const parsed: number[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index].trim();
    const value = Number(token);
    if (token === '' || !Number.isInteger(value)) {
      return { valid: false, error: `第 ${index + 1} 个元素“${token}”不是整数` };
    }
    if (value !== 0 && value !== 1 && value !== 2) {
      return { valid: false, error: `第 ${index + 1} 个元素只能是 0、1 或 2，当前是 ${value}` };
    }
    parsed.push(value);
  }

  return { valid: true, parsed };
}

export function formatColors(data: number[]): string {
  return `[${data.join(',')}]`;
}

export function generateRandomColors(): string {
  const length = Math.floor(Math.random() * 8) + 5;
  const data = Array.from({ length }, () => Math.floor(Math.random() * 3));
  return formatColors(data);
}

export const COLOR_SAMPLES: InputSample[] = [
  { id: 's1', label: '示例1', value: '[2,0,2,1,1,0]' },
  { id: 's2', label: '示例2', value: '[2,0,1]' },
  { id: 's3', label: '逆序', value: '[2,2,1,1,0,0]' },
  { id: 's4', label: '已排序', value: '[0,0,1,1,2,2]' }
];
