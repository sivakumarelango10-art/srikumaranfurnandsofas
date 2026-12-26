/** Writes every design as plain numbers, for render.py. Run: node scripts/render/export.mts <out_dir> */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerHooks } from 'node:module';

// The site's own files import each other the way Next.js allows. This lets Node read them too.
registerHooks({
  resolve(specifier, context, next) {
    const path = specifier.startsWith('@/') ? new URL(`../../src/${specifier.slice(2)}.ts`, import.meta.url).href : specifier;
    return next(path.startsWith('.') && !/\.\w+$/.test(path) ? `${path}.ts` : path, context);
  },
});
const { designs } = await import('../../src/content/designs.ts');
const { buildSofa } = await import('../../src/lib/sofa/geometry.ts');
const { cushionHex, findColour } = await import('../../src/lib/sofa/options.ts');
const { legFinishes, surfaces } = await import('../../src/lib/sofa/surfaces.ts');

const out = process.argv[2];
if (!out) throw new Error('Say where to write: node scripts/render/export.mts <out_dir>');
mkdirSync(out, { recursive: true });

for (const { slug, design } of designs) {
  const { parts, size } = buildSofa(design);
  const chunks: Buffer[] = [];
  let offset = 0;
  const write = (array: ArrayLike<number>, Type: Float32ArrayConstructor | Uint32ArrayConstructor) => {
    const data = Buffer.from(new Type(array).buffer);
    chunks.push(data);
    const at = { offset, count: array.length };
    offset += data.length;
    return at;
  };
  const meshes = Object.entries(parts).flatMap(([name, geometry]) =>
    geometry
      ? [{ name, position: write(geometry.attributes.position!.array, Float32Array), uv: write(geometry.attributes.uv!.array, Float32Array), index: write(geometry.index!.array, Uint32Array) }]
      : [],
  );
  writeFileSync(join(out, `${slug}.bin`), Buffer.concat(chunks));
  writeFileSync(join(out, `${slug}.json`), JSON.stringify({ meshes, size, fabric: design.fabric, leg: legFinishes[design.leg], colour: findColour(design.fabric, design.colour).hex, cushion: cushionHex(design)}));
}
writeFileSync(join(out, 'surfaces.json'), JSON.stringify(surfaces));
console.log(`${designs.length} designs written`);
