import { expect, test, type Page } from '@playwright/test';

/**
 * 题目专属断言：三种解法的分镜必须各自把「颜色分类」的关键教学点做对。
 * 通用用例（E2E-001 ~ E2E-015）不得因这些断言被删改。
 */

async function gotoHome(page: Page) {
  await page.goto('');
  await expect(page.getByTestId('app-root')).toBeVisible();
}

/** Step 元信息文本形如「Step 1 / 12」，做成稳定断言用的解析器。 */
async function stepInfo(page: Page): Promise<{ current: number; total: number }> {
  const text = await page.getByTestId('timeline-meta').innerText();
  const match = text.match(/Step\s+(\d+)\s*\/\s*(\d+)/);
  if (!match) {
    throw new Error(`无法解析步骤文本: ${text}`);
  }
  return { current: Number(match[1]), total: Number(match[2]) };
}

/**
 * 画布上当前可见槽位的数字与分区。
 * 只取不透明度已到位的节点：退场过渡中的旧槽位仍留在 DOM 里，不能算作当前画面。
 */
async function canvasCells(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-testid="canvas-svg"] .canvas-node[data-zone]'))
      .filter((node) => Number(getComputedStyle(node).opacity) > 0.99)
      .map((node) => ({
        label: node.querySelector('text.node-label')?.textContent ?? '',
        zone: node.getAttribute('data-zone') ?? '',
        status: node.getAttribute('data-status') ?? ''
      }))
  );
}

async function playToEnd(page: Page, solutionId: string) {
  await page.getByTestId(`solution-tab-${solutionId}`).click();
  await expect(page.getByTestId('timeline-meta')).toContainText('Step 1');

  // 用「下一步」逐个推进到最后，避免进度条拖拽在并发子进程下的时序抖动。
  const { total } = await stepInfo(page);
  for (let step = 2; step <= total; step += 1) {
    await page.getByTestId('next-step-btn').click();
  }
  await expect(page.getByTestId('timeline-meta')).toContainText(`Step ${total} / ${total}`);
  // 等过渡结束，退场中的旧槽位彻底移除。
  await page.waitForTimeout(500);
}

test.describe('颜色分类 · 题目专属教学断言', () => {
  test('三种解法都能排成 0 / 1 / 2 三段，且终帧全部为 done', async ({ page }) => {
    await gotoHome(page);

    for (const id of ['single-pointer', 'double-pointer-p0p1', 'double-pointer-p0p2']) {
      await playToEnd(page, id);
      const cells = await canvasCells(page);
      expect(cells.length).toBe(6);
      expect(cells.map((cell) => cell.label)).toEqual(['0', '0', '1', '1', '2', '2']);
      expect(cells.map((cell) => cell.zone)).toEqual(['zero', 'zero', 'one', 'one', 'two', 'two']);
      expect(cells.every((cell) => cell.status === 'done')).toBe(true);
      await expect(page.getByTestId('operation-badge')).toHaveAttribute('data-operation', 'done');
    }
  });

  test('步骤解说逐帧变化，且每帧只有一个 current 焦点', async ({ page }) => {
    await gotoHome(page);
    const narration = page.getByTestId('step-narration');
    const seen = new Set<string>();
    const { total } = await stepInfo(page);
    expect(total).toBeGreaterThan(10);

    for (let index = 0; index < Math.min(total, 8); index += 1) {
      const text = await narration.innerText();
      expect(text.trim().length).toBeGreaterThan(8);
      expect(seen.has(text), `解说重复：${text}`).toBe(false);
      seen.add(text);
      expect(await page.locator('.canvas-node[data-status="current"]').count()).toBeLessThanOrEqual(1);
      await page.getByTestId('next-step-btn').click();
      await expect(page.getByTestId('timeline-meta')).toContainText(`Step ${index + 2}`);
    }
  });

  test('p0/p2 解法出现“原地重查”，p0/p1 出现 p0 < p1 的第二次交换', async ({ page }) => {
    await gotoHome(page);

    await page.getByTestId('solution-tab-double-pointer-p0p2').click();
    const p0p2Narrations: string[] = [];
    const p0p2Total = (await stepInfo(page)).total;
    for (let index = 1; index <= p0p2Total; index += 1) {
      p0p2Narrations.push(await page.getByTestId('step-narration').innerText());
      if (index < p0p2Total) await page.getByTestId('next-step-btn').click();
    }
    expect(p0p2Narrations.some((text) => text.includes('还没检查'))).toBe(true);

    await page.getByTestId('solution-tab-double-pointer-p0p1').click();
    const p0p1Narrations: string[] = [];
    const p0p1Total = (await stepInfo(page)).total;
    for (let index = 1; index <= p0p1Total; index += 1) {
      p0p1Narrations.push(await page.getByTestId('step-narration').innerText());
      if (index < p0p1Total) await page.getByTestId('next-step-btn').click();
    }
    // 第二次交换的按钮文案里写的是「把被挤出的 1 移到 p1」，断言这个教学点。
    expect(p0p1Narrations.some((text) => text.includes('被挤出的 1'))).toBe(true);
    expect(p0p1Narrations.some((text) => text.includes('1 区重新连续'))).toBe(true);
  });

  test('自定义输入会重算分镜并回到 Step 1', async ({ page }) => {
    await gotoHome(page);
    const input = page.getByTestId('algo-input');
    await input.fill('[2,2,1,0]');
    await input.blur();

    await expect(page.getByTestId('input-error')).toHaveCount(0);
    await expect(page.getByTestId('timeline-meta')).toContainText('Step 1');
    await expect(page.getByTestId('canvas-input-echo')).toContainText('[2,2,1,0]');
    // 输入重算后帧内只有 4 个槽位；等退场过渡把旧槽位淡出后再取画面。
    await expect
      .poll(async () => (await canvasCells(page)).length, { timeout: 5000 })
      .toBe(4);
    const cells = await canvasCells(page);
    expect(cells.map((cell) => cell.label)).toEqual(['2', '2', '1', '0']);
  });

  test('减少动态偏好下信息完整（解说、徽标、图例仍更新）', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoHome(page);

    await expect(page.getByTestId('step-narration')).toBeVisible();
    await expect(page.getByTestId('canvas-legend')).toBeVisible();
    const before = await page.getByTestId('step-narration').innerText();
    await page.getByTestId('next-step-btn').click();
    await expect(page.getByTestId('step-narration')).not.toHaveText(before);
    await expect(page.getByTestId('operation-badge')).toBeVisible();
    expect(await page.locator('.canvas-node[data-status="current"]').count()).toBeGreaterThan(0);
  });
});
