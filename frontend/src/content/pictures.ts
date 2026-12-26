import type { MediaAsset } from '@/types/domain';
import { fabrics, findColour, shapes } from '@/lib/sofa/options';
import type { StartingDesign } from './designs';

/** Pictures drawn by scripts/render. None of them is a photograph of a finished sofa. */
const picture = (file: string, altText: string): MediaAsset => ({ id: file, url: `/images/${file}.webp`, altText });

export const designPicture = ({ slug, design }: StartingDesign, view: 'corner' | 'front'): MediaAsset => {
  const cloth = `${findColour(design.fabric, design.colour).name.toLowerCase()} ${fabrics[design.fabric].name.toLowerCase()}`;
  return picture(`${slug}-${view}`, `${shapes[design.shape].name} sofa in ${cloth}, seen from the ${view === 'front' ? 'front' : 'front corner'}`);
};

export const pictures = {
  heroWide: picture('hero-wide', 'Gold velvet three-seater beside a brass lamp, against a deep teal panelled wall'),
  heroTall: picture('hero-tall', 'Gold velvet three-seater beside a brass lamp, against a deep teal panelled wall'),
  corner: picture('room-corner', 'Teal velvet corner sofa in a pale room, with evening light across the wall'),
  curved: picture('room-curved', 'Plum velvet curved sofa on a pale rug, standing away from a sage wall'),
  leather: picture('room-leather', 'Tan leather sofa with rolled arms in a dark panelled room'),
  arm: picture('detail-arm', 'Rolled arm of a tan leather sofa, with piping around its front'),
  seat: picture('detail-seat', 'Seat and back cushions in teal velvet, edged with piping'),
  back: picture('detail-back', 'Upright channels along the back of a plum velvet curved sofa'),
};
