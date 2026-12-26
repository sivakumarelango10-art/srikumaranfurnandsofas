import { expect, it } from 'vitest';
import { shapes } from './options';
import { sofaForWall, wall } from './wall';

it('gives every wall a sofa that shape can really be', () => {
  for (let width = wall.min; width <= wall.max; width++) {
    const design = sofaForWall(width);
    const { width: allowed, side } = shapes[design.shape];
    expect(design.width).toBe(width);
    expect(width).toBeGreaterThanOrEqual(allowed.min);
    expect(width).toBeLessThanOrEqual(allowed.max);
    if (side) {
      expect(design.side).toBeGreaterThanOrEqual(side.min);
      expect(design.side).toBeLessThanOrEqual(side.max);
    }
  }
});

it.each([[150, 'two-seater'], [200, 'three-seater'], [290, 'l-shaped'], [400, 'u-shaped']])('a %i cm wall suits a %s', (width, shape) => {
  expect(sofaForWall(width).shape).toBe(shape);
});
