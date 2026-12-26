/** Everything a visitor can choose, and how a choice travels in a link or a message. */

export const shapeSlugs = ['two-seater', 'three-seater', 'l-shaped', 'u-shaped', 'recliner', 'designer'] as const;
export type ShapeSlug = (typeof shapeSlugs)[number];

interface Range {
  min: number;
  max: number;
  start: number;
}

interface ShapeOptions {
  name: string;
  width: Range;
  /** Length of the side section, measured from the wall. Only corner shapes have one. */
  side: Range | null;
  hasArms: boolean;
  hasLegs: boolean;
}

/** Sizes in centimetres. */
export const shapes: Record<ShapeSlug, ShapeOptions> = {
  'two-seater': { name: 'Two-seater', width: { min: 130, max: 190, start: 170 }, side: null, hasArms: true, hasLegs: true },
  'three-seater': { name: 'Three-seater', width: { min: 180, max: 270, start: 220 }, side: null, hasArms: true, hasLegs: true },
  'l-shaped': { name: 'L-shaped', width: { min: 210, max: 360, start: 280 }, side: { min: 160, max: 320, start: 220 }, hasArms: true, hasLegs: true },
  'u-shaped': { name: 'U-shaped', width: { min: 290, max: 450, start: 350 }, side: { min: 160, max: 280, start: 210 }, hasArms: true, hasLegs: true },
  recliner: { name: 'Recliner', width: { min: 95, max: 270, start: 100 }, side: null, hasArms: false, hasLegs: false },
  designer: { name: 'Curved', width: { min: 190, max: 300, start: 240 }, side: null, hasArms: false, hasLegs: true },
};

export const arms = { soft: 'Soft', slim: 'Slim', rolled: 'Rolled' } as const;
export type Arm = keyof typeof arms;

export const legs = { walnut: 'Walnut', brass: 'Brass', black: 'Black' } as const;
export type Leg = keyof typeof legs;

export interface Colour {
  slug: string;
  name: string;
  hex: string;
}

const colour = (name: string, hex: string): Colour => ({ slug: name.toLowerCase().replaceAll(' ', '-'), name, hex });

export const fabrics = {
  velvet: {
    name: 'Velvet',
    colours: [colour('Teal', '#0f4a50'), colour('Gold', '#b97f2a'), colour('Rust', '#84391f'), colour('Plum', '#4b2238'), colour('Forest', '#26442f'), colour('Midnight', '#1c2a44')],
  },
  chenille: {
    name: 'Chenille',
    colours: [colour('Oat', '#cbb994'), colour('Sage', '#7f8f78'), colour('Clay', '#a5673f'), colour('Slate', '#56646b'), colour('Cocoa', '#5f4230')],
  },
  boucle: {
    name: 'Bouclé',
    colours: [colour('Cream', '#e2d6be'), colour('Mist', '#b9bfba'), colour('Toffee', '#a37a50'), colour('Charcoal', '#46474a')],
  },
  linen: {
    name: 'Linen',
    colours: [colour('Sand', '#c6b48f'), colour('Sea', '#5f7f7c'), colour('Stone', '#a59c8c'), colour('Indigo', '#3a4a66'), colour('Terracotta', '#b06a48')],
  },
  leather: {
    name: 'Leather',
    colours: [colour('Tan', '#784825'), colour('Walnut', '#4b2b18'), colour('Oxblood', '#561f1c'), colour('Black', '#1f1c1a')],
  },
  leatherette: {
    name: 'Leatherette',
    colours: [colour('Ivory', '#ddd0b8'), colour('Coffee', '#5a3a26'), colour('Grey', '#77756f'), colour('Black', '#222020')],
  },
  suede: {
    name: 'Suede',
    colours: [colour('Camel', '#a87c4c'), colour('Olive', '#5d5b3a'), colour('Dusk', '#5a5566'), colour('Chestnut', '#6d3f26')],
  },
} as const satisfies Record<string, { name: string; colours: Colour[] }>;
export type FabricSlug = keyof typeof fabrics;
export const fabricSlugs = Object.keys(fabrics) as FabricSlug[];

export interface SofaDesign {
  shape: ShapeSlug;
  /** Centimetres. */
  width: number;
  side: number;
  /** Which side the long section is on, seen from the front. */
  sideOn: 'left' | 'right';
  /** True for an open end to lie on, false for a side with its own back. */
  openEnd: boolean;
  arm: Arm;
  leg: Leg;
  fabric: FabricSlug;
  colour: string;
  cushions: boolean;
}

export const findColour = (fabric: FabricSlug, slug: string): Colour => {
  const colours: readonly Colour[] = fabrics[fabric].colours;
  return colours.find((c) => c.slug === slug) ?? colours[0]!;
};

/** Loose cushions are velvet, in teal or gold: whichever stands out from the sofa. */
export const cushionHex = ({ fabric, colour: slug }: SofaDesign): string => {
  const hex = findColour(fabric, slug).hex;
  const [red, , blue] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
  return red > blue + 12 ? '#0f4a50' : '#b97f2a';
};

/** A complete design to start from. */
export const startingDesign = (shape: ShapeSlug, over: Partial<SofaDesign> = {}): SofaDesign => ({
  shape,
  width: shapes[shape].width.start,
  side: shapes[shape].side?.start ?? 0,
  sideOn: 'right',
  openEnd: false,
  arm: 'soft',
  leg: shape === 'designer' ? 'brass' : 'walnut',
  fabric: 'velvet',
  colour: 'teal',
  cushions: shape !== 'recliner',
  ...over,
});

const has = <T extends object>(options: T, key: string | null): key is Extract<keyof T, string> =>
  key !== null && Object.hasOwn(options, key);

const within = (raw: string | null, range: Range): number => {
  const value = Math.round(Number(raw));
  return raw === null || raw === '' || !Number.isFinite(value) ? range.start : Math.min(range.max, Math.max(range.min, value));
};

/** Reads a shared link. Anything missing or invalid falls back to a sensible choice. */
export function designFromQuery(query: URLSearchParams): SofaDesign {
  const shapeKey = query.get('shape');
  const shape = has(shapes, shapeKey) ? shapeKey : 'l-shaped';
  const start = startingDesign(shape);
  const { width, side } = shapes[shape];
  const arm = query.get('arm');
  const leg = query.get('legs');
  const fabricKey = query.get('fabric');
  const fabric = has(fabrics, fabricKey) ? fabricKey : start.fabric;
  return {
    shape,
    width: within(query.get('width'), width),
    side: side ? within(query.get('side'), side) : 0,
    sideOn: query.get('on') === 'left' ? 'left' : 'right',
    openEnd: shape === 'l-shaped' && query.get('end') === 'open',
    arm: has(arms, arm) ? arm : start.arm,
    leg: has(legs, leg) ? leg : start.leg,
    fabric,
    colour: findColour(fabric, query.get('colour') ?? '').slug,
    cushions: query.has('cushions') ? query.get('cushions') === 'yes' : start.cushions,
  };
}

export function designToQuery(design: SofaDesign): string {
  const { side, hasArms, hasLegs } = shapes[design.shape];
  const query = new URLSearchParams({ shape: design.shape, width: String(design.width) });
  if (side) query.set('side', String(design.side));
  if (design.shape === 'l-shaped') {
    query.set('on', design.sideOn);
    query.set('end', design.openEnd ? 'open' : 'back');
  }
  if (hasArms) query.set('arm', design.arm);
  if (hasLegs) query.set('legs', design.leg);
  query.set('fabric', design.fabric);
  query.set('colour', design.colour);
  query.set('cushions', design.cushions ? 'yes' : 'no');
  return query.toString();
}

/** The design in words, one choice per line. */
export function describeDesign(design: SofaDesign): { label: string; value: string }[] {
  const { name, side, hasArms, hasLegs } = shapes[design.shape];
  const lines = [{ label: 'Shape', value: name }];
  lines.push({ label: 'Width', value: `${design.width} cm` });
  if (side) lines.push({ label: design.shape === 'u-shaped' ? 'Both sides' : 'Side', value: `${design.side} cm` });
  if (design.shape === 'l-shaped') {
    lines.push({ label: 'Long section', value: `On the ${design.sideOn}, ${design.openEnd ? 'open end' : 'with a back'}` });
  }
  if (hasArms) lines.push({ label: 'Arms', value: arms[design.arm] });
  if (hasLegs) lines.push({ label: 'Legs', value: legs[design.leg] });
  lines.push({ label: 'Fabric', value: `${fabrics[design.fabric].name}, ${findColour(design.fabric, design.colour).name.toLowerCase()}` });
  if (design.cushions) lines.push({ label: 'Cushions', value: 'Yes' });
  return lines;
}
