import { fabrics, fabricSlugs, type FabricSlug } from '@/lib/sofa/options';
import type { Material } from '@/types/domain';

/** What each cloth is like to live with. General knowledge about the cloth, not a promise about a product. */
const notes: Record<FabricSlug, { description: string; care: string; textureAlt: string }> = {
  velvet: { description: 'A soft pile that changes tone as you brush it.', care: 'Brush it one way with a soft brush. Blot spills at once and do not rub.', textureAlt: 'Folds of teal velvet' },
  chenille: { description: 'Thick, tufted yarn. Warm to touch, with a slight shine along the ribs.', care: 'Vacuum with a soft head. Keep rings and buckles away from the loops.', textureAlt: 'Folds of clay-coloured chenille' },
  boucle: { description: 'Looped yarn with a springy, uneven surface.', care: 'Vacuum gently. Snip a pulled loop, never tug it. Not ideal with cats.', textureAlt: 'Folds of cream bouclé' },
  linen: { description: 'A plain, open weave that stays cool to sit on. It creases, and that is part of its look.', care: 'Vacuum often. Keep it out of strong sun, which fades it.', textureAlt: 'Folds of sand-coloured linen' },
  leather: { description: 'Smooth and firm at first, softer with every year of use.', care: 'Wipe with a dry cloth. Keep it away from direct sun and heat.', textureAlt: 'Folds of tan leather' },
  leatherette: { description: 'The look of leather in a coated cloth, and simple to wipe clean.', care: 'Wipe with a damp cloth. Keep sharp edges and ink away.', textureAlt: 'Folds of coffee-coloured leatherette' },
  suede: { description: 'A brushed, matt surface, close to velvet but drier to touch.', care: 'Brush it when dry. Water leaves marks, so blot quickly.', textureAlt: 'Folds of camel suede' },
};

export const ownMaterials: Material[] = fabricSlugs.map((slug) => ({
  id: slug,
  slug,
  name: fabrics[slug].name,
  description: notes[slug].description,
  care: notes[slug].care,
  texture: { id: `fabric-${slug}`, url: `/images/fabric-${slug}.webp`, altText: notes[slug].textureAlt },
  variants: fabrics[slug].colours.map((colour) => ({ id: colour.slug, name: colour.name, swatchHex: colour.hex })),
}));
