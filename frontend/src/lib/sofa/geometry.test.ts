import { Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { buildSofa } from './geometry';
import { shapeSlugs, shapes, startingDesign, type SofaDesign } from './options';

const designs: [string, SofaDesign][] = shapeSlugs.flatMap((shape) => {
  const { width, side } = shapes[shape];
  return [
    [`${shape} smallest`, startingDesign(shape, { width: width.min, side: side?.min ?? 0 })],
    [`${shape} to start`, startingDesign(shape)],
    [`${shape} largest`, startingDesign(shape, { width: width.max, side: side?.max ?? 0, arm: 'rolled' })],
  ] as [string, SofaDesign][];
});
designs.push(['open left end', startingDesign('l-shaped', { openEnd: true, sideOn: 'left', arm: 'slim' })]);

const check = (geometry: BufferGeometry) => {
  const { position, normal, uv } = geometry.attributes;
  for (const attribute of [position, normal, uv]) {
    expect(attribute!.array.every(Number.isFinite)).toBe(true);
  }
  expect(Math.max(...geometry.index!.array.slice(-600))).toBeLessThan(position!.count);
};

describe('buildSofa', () => {
  it.each(designs)('%s is as wide as asked and stands on the floor', (_, design) => {
    const { size, parts } = buildSofa(design);
    expect(size.width * 100).toBeGreaterThan(design.width - 4);
    expect(size.width * 100).toBeLessThan(design.width + 4);
    if (design.side) expect(Math.abs(size.depth * 100 - design.side)).toBeLessThan(5);
    expect(size.floor).toBeGreaterThan(-0.005);
    expect(size.floor).toBeLessThan(0.05);
    expect(size.height).toBeLessThan(1.15);
    Object.values(parts).forEach((geometry) => geometry && check(geometry));
  });

  it('faces outwards, so light falls on it correctly', () => {
    const { fabric } = buildSofa(startingDesign('two-seater')).parts;
    const { position, normal } = fabric.attributes;
    const index = fabric.index!;
    const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    let agree = 0;
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(position!, index.getX(i));
      b.fromBufferAttribute(position!, index.getX(i + 1)).sub(a);
      c.fromBufferAttribute(position!, index.getX(i + 2)).sub(a);
      n.fromBufferAttribute(normal!, index.getX(i));
      if (b.cross(c).dot(n) > -1e-9) agree += 1;
    }
    expect(agree / (index.count / 3)).toBeGreaterThan(0.99);
  });

  it('moves the long section to the side that was asked for', () => {
    const front = (sideOn: 'left' | 'right') => {
      const { position } = buildSofa(startingDesign('l-shaped', { sideOn, cushions: false })).parts.fabric.attributes;
      let sum = 0;
      for (let i = 0; i < position!.count; i++) if (position!.getZ(i) > 0.8) sum += position!.getX(i);
      return Math.sign(sum);
    };
    expect(front('right')).toBe(1);
    expect(front('left')).toBe(-1);
  });

  it('stays light enough for a phone', () => {
    const { parts } = buildSofa(startingDesign('u-shaped', { width: 450, side: 280 }));
    const triangles = Object.values(parts).reduce((sum, g) => sum + (g ? g.index!.count / 3 : 0), 0);
    expect(triangles).toBeLessThan(110_000);
  });
});
