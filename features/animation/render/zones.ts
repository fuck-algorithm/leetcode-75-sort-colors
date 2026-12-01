import * as d3 from 'd3';
import type { CanvasNode, CanvasPointer, ZoneKind } from '../../../types';
import { fadeOutAndRemove, nodeSize, type LayerSelection, type RenderTiming } from './common';

const ZONE_TITLES: Record<ZoneKind, string> = {
  zero: '0 区 · 红',
  one: '1 区 · 白',
  two: '2 区 · 蓝',
  unsorted: '待处理区'
};

const ZONE_FILLS: Record<ZoneKind, string> = {
  zero: 'rgba(217, 72, 72, 0.12)',
  one: 'rgba(148, 168, 160, 0.12)',
  two: 'rgba(47, 111, 158, 0.12)',
  unsorted: 'rgba(93, 113, 107, 0.07)'
};

const ZONE_STROKES: Record<ZoneKind, string> = {
  zero: 'rgba(217, 72, 72, 0.55)',
  one: 'rgba(120, 140, 132, 0.5)',
  two: 'rgba(47, 111, 158, 0.5)',
  unsorted: 'rgba(93, 113, 107, 0.3)'
};

export interface ZoneBand {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  fill: string;
  stroke: string;
}

/**
 * 由槽位节点推导区域底带：同一 zone 的连续槽位合并成一条带，
 * 宽度和位置只由槽位坐标决定，随交换与指针移动稳定过渡。
 */
export function zoneBands(nodes: CanvasNode[]): ZoneBand[] {
  const cells = nodes.filter((node) => node.shape === 'cell' && node.zone);
  if (cells.length === 0) {
    return [];
  }
  const size = nodeSize(cells[0]);
  // 区域标题画在底带内部顶边；底带顶边 = 槽位顶边 - 22，标题基线 +2，不进入指针行。
  const bands: ZoneBand[] = [];
  let start = 0;
  for (let index = 1; index <= cells.length; index += 1) {
    const ended = index === cells.length || cells[index].zone !== cells[start].zone;
    if (!ended) {
      continue;
    }
    const zone = cells[start].zone as ZoneKind;
    const firstX = cells[start].x;
    const lastX = cells[index - 1].x;
    bands.push({
      id: `zone-${zone}-${start}`,
      x: firstX - size.width / 2 - 6,
      y: cells[start].y - size.height / 2 - 24,
      width: lastX - firstX + size.width + 12,
      height: size.height + (size.height >= 60 ? 70 : 44),
      title: ZONE_TITLES[zone],
      fill: ZONE_FILLS[zone],
      stroke: ZONE_STROKES[zone]
    });
    start = index;
  }
  return bands;
}

/**
 * 数组索引刻度：只在槽位太窄放不下索引时出现，
 * 每 5 个（或按可用宽度自适应）标一个索引，保证长数组也能读数。
 */
export function renderIndexTicks(layer: LayerSelection, nodes: CanvasNode[], timing: RenderTiming): void {
  const cells = nodes.filter((node) => node.shape === 'cell');
  if (cells.length < 2 || !cells[0].size) {
    layer.selectAll('g.canvas-tick').data([]).join('g');
    return;
  }
  const size = cells[0].size!;
  const stride = Math.max(1, Math.ceil(Math.max(48, size.width * 2.2) / (cells[1].x - cells[0].x || 1)));
  // 太宽/太密都不标刻：槽位足够宽时索引已画在槽位下方，不需要重复。
  if (size.width >= 34) {
    layer.selectAll('g.canvas-tick').data([]).join('g');
    return;
  }
  const ticks = cells
    .filter((node, index) => index % stride === 0)
    .map((node) => ({
      id: `tick-${node.id}`,
      x: node.x,
      y: node.y + size.height / 2 + (size.height >= 40 ? 16 : 12),
      label: node.id.slice(1)
    }));

  const join = layer.selectAll<SVGGElement, (typeof ticks)[number]>('g.canvas-tick').data(ticks, (tick) => tick.id);
  const enter = join.enter().append('g').attr('class', 'canvas-tick')
    .call((group) => group.append('line').attr('class', 'tick-line'))
    .call((group) => group.append('text').attr('class', 'tick-label').attr('text-anchor', 'middle'));
  const merged = enter.merge(join);
  merged.select('line').attr('x1', (tick) => tick.x).attr('y1', (tick) => tick.y - 4)
    .attr('x2', (tick) => tick.x).attr('y2', (tick) => tick.y);
  merged.select('text').attr('x', (tick) => tick.x).attr('y', (tick) => tick.y + 10).text((tick) => tick.label);
  fadeOutAndRemove(join.exit(), timing);
}

/** 区域底带画在容器层最前面，不遮挡槽位。 */
export function renderZoneBands(layer: LayerSelection, nodes: CanvasNode[], timing: RenderTiming): void {
  const bands = zoneBands(nodes);
  const join = layer.selectAll<SVGGElement, ZoneBand>('g.canvas-zone').data(bands, (band) => band.id);

  const enter = join
    .enter()
    .append('g')
    .attr('class', 'canvas-zone')
    .attr('opacity', 0)
    .call((group) => group.append('rect').attr('class', 'zone-band').attr('rx', 12))
    .call((group) => group.append('text').attr('class', 'zone-band-title').attr('text-anchor', 'middle'));

  const zones = enter.merge(join);
  zones
    .attr('data-zone-id', (band) => band.id)
    .attr('data-zone', (band) => band.id.split('-')[1] ?? '');

  const rect = zones
    .select<SVGRectElement>('rect.zone-band')
    .attr('fill', (band) => band.fill)
    .attr('stroke', (band) => band.stroke);
  const title = zones
    .select<SVGTextElement>('text.zone-band-title')
    .text((band) => band.title)
    .attr('y', 3);

  if (timing.reduced) {
    fadeOutAndRemove(join.exit<ZoneBand>(), timing);
    zones.attr('opacity', 1);
    rect.attr('x', (band) => band.x).attr('y', (band) => band.y)
      .attr('width', (band) => band.width).attr('height', (band) => band.height);
    title.attr('x', (band) => band.x + band.width / 2).attr('transform', (band) => `translate(0,${band.y})`);
    return;
  }

  fadeOutAndRemove(join.exit<ZoneBand>(), timing);
  zones
    .interrupt('zone')
    .transition('zone')
    .duration(timing.updateMs)
    .ease(d3.easeCubicOut)
    .attr('opacity', 1);

  rect
    .interrupt('zone-shape')
    .transition('zone-shape')
    .duration(timing.updateMs)
    .ease(d3.easeCubicOut)
    .attr('x', (band) => band.x)
    .attr('y', (band) => band.y)
    .attr('width', (band) => band.width)
    .attr('height', (band) => band.height);

  title
    .interrupt('zone-title')
    .transition('zone-title')
    .duration(timing.updateMs)
    .attr('x', (band) => band.x + band.width / 2)
    .attr('transform', (band) => `translate(0,${band.y})`);
}

/** 指针标记：箭头 + 名字 + 语义短说明，位置只随索引平移。 */
export function renderPointers(layer: LayerSelection, pointers: CanvasPointer[], timing: RenderTiming): void {
  const join = layer.selectAll<SVGGElement, CanvasPointer>('g.canvas-pointer').data(pointers, (pointer) => pointer.id);

  const enter = join
    .enter()
    .append('g')
    .attr('class', 'canvas-pointer')
    .attr('opacity', 0)
    .call((group) => group.append('path').attr('class', 'pointer-arrow'))
    .call((group) => group.append('text').attr('class', 'pointer-label').attr('text-anchor', 'middle'))
    .call((group) => group.append('text').attr('class', 'pointer-hint').attr('text-anchor', 'middle'));

  const merged = enter.merge(join);
  merged
    .attr('data-pointer-id', (pointer) => pointer.id)
    .attr('data-pointer-label', (pointer) => pointer.label);

  merged.select<SVGPathElement>('path.pointer-arrow').attr('d', 'M 0 0 L -9 -16 L 9 -16 Z').attr('fill', (pointer) => pointer.color);
  merged
    .select<SVGTextElement>('text.pointer-label')
    .text((pointer) => pointer.label)
    .attr('y', -24)
    .attr('fill', (pointer) => pointer.color);
  merged
    .select<SVGTextElement>('text.pointer-hint')
    .text((pointer) => pointer.hint)
    .attr('y', -40);

  if (timing.reduced) {
    fadeOutAndRemove(join.exit<CanvasPointer>(), timing);
    merged.attr('transform', (pointer) => `translate(${pointer.x},${pointer.y})`).attr('opacity', 1);
    return;
  }

  fadeOutAndRemove(join.exit<CanvasPointer>(), timing);
  merged.interrupt('pointer-exit');

  merged
    .interrupt('pointer-move')
    .transition('pointer-move')
    .duration(timing.updateMs)
    .ease(d3.easeCubicOut)
    .attr('transform', (pointer) => `translate(${pointer.x},${pointer.y})`)
    .attr('opacity', 1);
}
