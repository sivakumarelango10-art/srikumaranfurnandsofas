import type { Metadata } from 'next';
import { Creations } from '@/components/home/creations';
import { FabricBand, type PicturedMaterial } from '@/components/home/fabric-band';
import { Hero } from '@/components/home/hero';
import { Introduction } from '@/components/home/introduction';
import { OnGoogle } from '@/components/home/on-google';
import { Shapes } from '@/components/home/shapes';
import { Testimonials } from '@/components/home/testimonials';
import { WallStudio } from '@/components/home/wall-studio';
import { EnquiryBand } from '@/components/ui/enquiry-band';
import { getCreations, getMaterials, getShapes, getSiteContent, getTestimonials } from '@/lib/api';
import { getEnquiryLink } from '@/lib/enquiry';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const [{ whatsappNumber, foundedYear }, shapes, materials, creations, testimonials] = await Promise.all([
    getSiteContent(),
    getShapes(),
    getMaterials(),
    getCreations(),
    getTestimonials(),
  ]);
  const enquiry = getEnquiryLink(whatsappNumber);

  return (
    <>
      <Hero enquiry={enquiry} foundedYear={foundedYear} />
      <WallStudio />
      <Shapes shapes={shapes} />
      <FabricBand materials={materials.filter((material): material is PicturedMaterial => material.texture !== null)} />
      <Introduction foundedYear={foundedYear} />
      <Creations projects={creations} />
      <Testimonials testimonials={testimonials} />
      <OnGoogle />
      <EnquiryBand enquiry={enquiry} />
    </>
  );
}
