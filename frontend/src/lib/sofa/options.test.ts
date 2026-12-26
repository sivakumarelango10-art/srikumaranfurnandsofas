import { describe, expect, it } from 'vitest';
import { describeDesign, designFromQuery, designToQuery, fabrics, shapeSlugs, shapes, startingDesign } from './options';

const read = (query: string) => designFromQuery(new URLSearchParams(query));

describe('design links', () => {
  it.each(shapeSlugs)('a %s survives the trip through a link', (shape) => {
    const design = startingDesign(shape, { fabric: 'leather', colour: 'tan', width: shapes[shape].width.min + 5, cushions: false });
    const read1 = read(designToQuery(design));
    expect(designToQuery(read1)).toBe(designToQuery(design));
  });

  it('keeps sizes inside what the shape allows', () => {
    expect(read('shape=two-seater&width=9000').width).toBe(190);
    expect(read('shape=two-seater&width=-5').width).toBe(130);
    expect(read('shape=l-shaped&side=1').side).toBe(160);
  });

  it.each(['', 'shape=throne', 'shape=constructor', 'width=NaN', 'width=', 'fabric=__proto__', 'fabric=velvet&colour=nope'])(
    'falls back to a complete design for "%s"',
    (query) => {
      const design = read(query);
      expect(design.shape).toBe('l-shaped');
      expect(design.width).toBe(280);
      expect(fabrics[design.fabric].colours.map(({ slug }) => slug as string)).toContain(design.colour);
    },
  );

  it('only an L-shaped sofa can have an open end', () => {
    expect(read('shape=u-shaped&end=open').openEnd).toBe(false);
    expect(read('shape=l-shaped&end=open').openEnd).toBe(true);
  });
});

describe('describeDesign', () => {
  it('names every choice that applies', () => {
    const text = describeDesign(startingDesign('l-shaped', { openEnd: true, sideOn: 'left' })).map(({ label, value }) => `${label}: ${value}`);
    expect(text).toEqual(['Shape: L-shaped', 'Width: 280 cm', 'Side: 220 cm', 'Long section: On the left, open end', 'Arms: Soft', 'Legs: Walnut', 'Fabric: Velvet, teal', 'Cushions: Yes']);
  });

  it('leaves out arms and legs where the shape has no choice', () => {
    const labels = describeDesign(startingDesign('recliner')).map(({ label }) => label);
    expect(labels).toEqual(['Shape', 'Width', 'Fabric']);
  });
});
