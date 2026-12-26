import { startingDesign, type ShapeSlug, type SofaDesign } from '@/lib/sofa/options';

/**
 * Designs a visitor can start from. They are drawings made by the site's own 3D model, not stocked products:
 * those come from the API, with photographs.
 */
export interface StartingDesign {
  slug: string;
  name: string;
  /** Says what the shape is good for. No claims about materials inside or guarantees. */
  description: string;
  design: SofaDesign;
}

const entry = (
  slug: string,
  name: string,
  description: string,
  shape: ShapeSlug,
  over: Partial<SofaDesign>,
): StartingDesign => ({ slug, name, description, design: startingDesign(shape, over) });

export const designs: StartingDesign[] = [
  entry('corner-sofa', 'Corner sofa', 'Two full sides with a seat in the corner, so nobody ends up on a dining chair.', 'l-shaped', { fabric: 'velvet', colour: 'teal', width: 290, side: 230 }),
  entry('soft-arm-three-seater', 'Soft-arm three-seater', 'Rounded arms you can lean on or lie against. An easy one to place in most living rooms.', 'three-seater', { fabric: 'velvet', colour: 'gold', leg: 'brass' }),
  entry('curved-sofa', 'Curved sofa', 'An upright, channelled back that bends towards the room. Made to stand away from the wall.', 'designer', { fabric: 'velvet', colour: 'plum' }),
  entry('open-end-corner-sofa', 'Open-end corner sofa', 'One end is left open to stretch out on, and it keeps the view across the room clear.', 'l-shaped', { fabric: 'linen', colour: 'sea', arm: 'slim', leg: 'black', openEnd: true, width: 270, side: 175 }),
  entry('rolled-arm-three-seater', 'Rolled-arm three-seater', 'Traditional rolled arms with piping along the front. At home in a formal room.', 'three-seater', { fabric: 'leather', colour: 'tan', arm: 'rolled', width: 230, cushions: false }),
  entry('slim-arm-two-seater', 'Slim-arm two-seater', 'Narrow arms leave more of the width for sitting, which helps in a small room.', 'two-seater', { fabric: 'boucle', colour: 'cream', arm: 'slim', leg: 'black' }),
  entry('u-shaped-sofa', 'U-shaped sofa', 'Three sides facing each other, for a big family and a big room.', 'u-shaped', { fabric: 'suede', colour: 'camel' }),
  entry('single-recliner', 'Single recliner', 'A chair with a wide footrest, for the person who always picks the same seat.', 'recliner', { fabric: 'leather', colour: 'walnut' }),
  entry('slim-arm-three-seater', 'Slim-arm three-seater', 'Straight lines and thin arms, with room for three across.', 'three-seater', { fabric: 'chenille', colour: 'sage', arm: 'slim', width: 215 }),
  entry('rolled-arm-corner-sofa', 'Rolled-arm corner sofa', 'The corner sofa with traditional arms and piping.', 'l-shaped', { fabric: 'velvet', colour: 'rust', arm: 'rolled', sideOn: 'left', width: 285, side: 235 }),
  entry('rolled-arm-two-seater', 'Rolled-arm two-seater', 'Pairs with a larger sofa, or stands alone under a window.', 'two-seater', { fabric: 'velvet', colour: 'forest', arm: 'rolled', width: 175 }),
  entry('three-seat-recliner', 'Three-seat recliner', 'The two outer seats open with a footrest. The middle one stays upright.', 'recliner', { fabric: 'leatherette', colour: 'coffee', width: 245 }),
  entry('small-curved-sofa', 'Small curved sofa', 'The same curve in a size that suits a bedroom or a bay window.', 'designer', { fabric: 'boucle', colour: 'mist', width: 195 }),
  entry('slim-arm-u-shaped-sofa', 'Slim-arm U-shaped sofa', 'Thin arms and straight sides make a very large sofa look lighter.', 'u-shaped', { fabric: 'chenille', colour: 'oat', arm: 'slim', leg: 'black', width: 340, side: 200 }),
];
