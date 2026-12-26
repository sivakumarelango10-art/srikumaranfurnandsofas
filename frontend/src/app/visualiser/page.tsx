import type { Metadata } from 'next';
import { Visualiser } from '@/components/visualiser/visualiser';
import { getShapes, getSiteContent } from '@/lib/api';
import { designFromQuery, designToQuery } from '@/lib/sofa/options';

export const metadata: Metadata = {
  title: 'Design your sofa',
  description: 'Choose a shape, set the size and try fabrics on a sofa you can turn around in 3D.',
  alternates: { canonical: '/visualiser' },
};

export default async function VisualiserPage({ searchParams }: PageProps<'/visualiser'>) {
  const [params, shapes, { whatsappNumber }] = await Promise.all([searchParams, getShapes(), getSiteContent()]);
  const given = Object.entries(params).flatMap(([key, value]) => (typeof value === 'string' ? [[key, value]] : []));
  const query = designToQuery(designFromQuery(new URLSearchParams(given)));
  // The key starts a new design when a different link is opened while this page is already showing.
  return <Visualiser key={query} query={query} offered={shapes.map(({ slug }) => slug)} whatsappNumber={whatsappNumber} />;
}
