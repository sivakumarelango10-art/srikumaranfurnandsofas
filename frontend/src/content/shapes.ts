import type { ShapeSlug } from '@/lib/sofa/options';

/** The shapes, in the order a visitor meets them, each with the design that pictures it. */
export const shapeStories: { slug: ShapeSlug; name: string; title: string; description: string; pictured: string }[] = [
  { slug: 'l-shaped', name: 'L-shaped', title: 'L-shaped sofas', description: 'Fits a corner and leaves room to stretch out.', pictured: 'corner-sofa' },
  { slug: 'three-seater', name: 'Three-seater', title: 'Three-seater sofas', description: 'The main sofa for a family living room.', pictured: 'rolled-arm-three-seater' },
  { slug: 'two-seater', name: 'Two-seater', title: 'Two-seater sofas', description: 'For smaller rooms, or to face a larger sofa.', pictured: 'slim-arm-two-seater' },
  { slug: 'u-shaped', name: 'U-shaped', title: 'U-shaped sofas', description: 'Seats a large family facing each other.', pictured: 'u-shaped-sofa' },
  { slug: 'recliner', name: 'Recliner', title: 'Recliners', description: 'Leans back when you do.', pictured: 'single-recliner' },
  { slug: 'designer', name: 'Curved', title: 'Curved sofas', description: 'Made to be seen from every side.', pictured: 'curved-sofa' },
];
