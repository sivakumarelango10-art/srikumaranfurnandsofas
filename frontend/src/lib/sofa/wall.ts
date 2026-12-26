import { type ShapeSlug, shapes, startingDesign, type SofaDesign } from './options';

export const wall = { min: 140, max: 450, start: 290 } as const;

/** The largest shape that suits a wall, in centimetres. */
const shapeFor = (width: number): ShapeSlug =>
  width < 180 ? 'two-seater' : width < 240 ? 'three-seater' : width < 350 ? 'l-shaped' : 'u-shaped';

/** A sofa that fills a wall. */
export function sofaForWall(width: number): SofaDesign {
  const shape = shapeFor(width);
  const { side } = shapes[shape];
  const depth = side ? Math.round(Math.min(side.max, Math.max(side.min, width * (shape === 'u-shaped' ? 0.55 : 0.76)))) : 0;
  return startingDesign(shape, { width, side: depth, fabric: 'velvet', colour: 'rust', sideOn: 'right' });
}
