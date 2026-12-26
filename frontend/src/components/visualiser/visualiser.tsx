'use client';

import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { EnquiryDialog } from '@/components/enquiry/enquiry-dialog';
import { SofaView } from '@/components/three/sofa-view';
import type { View } from '@/components/three/sofa-scene';
import { BackLink } from '@/components/ui/back-link';
import { Range } from '@/components/ui/range';
import { ShapeIcon } from '@/components/ui/shape-icon';
import { shapeStories } from '@/content/shapes';
import {
  arms,
  describeDesign,
  designFromQuery,
  designToQuery,
  fabrics,
  fabricSlugs,
  findColour,
  legs,
  shapes,
  type ShapeSlug,
  type SofaDesign,
  startingDesign,
} from '@/lib/sofa/options';
import { legFinishes } from '@/lib/sofa/surfaces';
import { Choice } from './choice';

const views: { view: View; label: string }[] = [
  { view: 'corner', label: 'Corner' },
  { view: 'front', label: 'Front' },
  { view: 'side', label: 'Side' },
  { view: 'back', label: 'Back' },
  { view: 'top', label: 'Top' },
];
const ZOOMS = [0.8, 1, 1.3, 1.7];

/** What the tool shows when nothing has been chosen. */
const first = designFromQuery(new URLSearchParams());

const entries = <T extends string>(options: Record<T, string>) =>
  (Object.entries(options) as [T, string][]).map(([value, label]) => ({ value, label }));

interface VisualiserProps {
  /** The design in the link that was opened. */
  query: string;
  offered: ShapeSlug[];
  whatsappNumber: string;
}

export function Visualiser({ query, offered, whatsappNumber }: VisualiserProps) {
  // Coming back with the browser's button, the address knows the last design. The page only knows the first.
  const address = useSearchParams();
  const [design, setDesign] = useState(() => designFromQuery(new URLSearchParams(address.toString())));
  const [look, setLook] = useState<{ view: View; request: number }>({ view: 'corner', request: 0 });
  const [zoom, setZoom] = useState(1);
  const [showSizes, setShowSizes] = useState(false);
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const [undo, setUndo] = useState<SofaDesign | null>(null);
  const colourName = useId();

  const link = designToQuery(design);
  const path = `/visualiser?${link}`;
  const { width, side, hasArms, hasLegs, name } = shapes[design.shape];
  const colour = findColour(design.fabric, design.colour);

  // The address follows the design, so reloading or sharing keeps it. Browsers limit how often it may change.
  useEffect(() => {
    if (`?${link}` === window.location.search || (link === query && !window.location.search)) return;
    // Handing over the router's own state changes the address alone. With null, the router would take part,
    // and drop the page that somebody has just asked for.
    const write = () => {
      if (window.location.pathname === '/visualiser') window.history.replaceState(window.history.state, '', path);
    };
    const wait = setTimeout(write, 300);
    // Leaving sooner than that, the design is still kept.
    const leaving = (event: MouseEvent) => {
      if (!(event.target as Element).closest('a')) return;
      clearTimeout(wait);
      write();
    };
    document.addEventListener('click', leaving, { capture: true });
    return () => {
      clearTimeout(wait);
      document.removeEventListener('click', leaving, { capture: true });
    };
  }, [link, path, query]);

  const change = (over: Partial<SofaDesign>) => {
    setCopied('no');
    setUndo(null);
    setDesign((now) => ({ ...now, ...over }));
  };
  const startAgain = () => {
    change(first);
    setUndo(design);
    setZoom(1);
    setLook(({ request }) => ({ view: 'corner', request: request + 1 }));
  };
  const changeShape = (shape: ShapeSlug) => {
    const { arm, leg, fabric, colour: slug } = design;
    change({ ...startingDesign(shape), arm, leg, fabric, colour: slug });
  };
  const copy = async () => {
    try {
      // The browsers inside some apps have no clipboard at all, which fails here too.
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied('yes');
    } catch (error) {
      console.warn('The link could not be copied.', error);
      setCopied('failed');
    }
  };

  const pictured = shapeStories.find(({ slug }) => slug === design.shape)!.pictured;
  const control = 'min-h-12 min-w-11 px-3 text-teal underline-offset-8 hover:underline sm:px-4';
  // Without 3D there is nothing to turn or measure.
  const onlyIn3D = '[[data-3d=failed]~&]:hidden [[data-3d=unable]~&]:hidden';

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_28rem] short:grid-cols-2">
      {/* On a computer this column is as tall as the choices. On a phone only the sofa itself matters. */}
      <div className="max-lg:contents lg:bg-linen short:block short:bg-linen">
        <div className="sticky top-0 z-2 h-[46svh] bg-linen lg:top-12 lg:h-[calc(100dvh-6rem)] short:top-0 short:h-dvh">
          <SofaView
            design={design}
            view={look.view}
            request={look.request}
            zoom={ZOOMS[zoom]!}
            showSizes={showSizes}
            label={`${name} sofa in ${colour.name.toLowerCase()} ${fabrics[design.fabric].name.toLowerCase()}. Drag to turn it.`}
            poster={
              <Image src={`/images/${pictured}-corner.webp`} alt="" fill sizes="(min-width: 64rem) 70vw, 100vw" preload className="object-cover" />
            }
            className="h-full [--bar:3rem] lg:[--bar:4.5rem]"
          />
          <BackLink href="/sofas" toPrevious className="absolute top-0 left-0 z-1 bg-ivory/90 pr-4 pl-5 sm:pl-8 lg:bg-transparent">
            Go back
          </BackLink>
          <div role="group" aria-label="See it from" className={`absolute inset-x-0 bottom-0 z-1 flex bg-ivory/90 px-2 sm:px-4 lg:bg-transparent lg:pb-6 ${onlyIn3D}`}>
            {views.map(({ view, label }) => (
              <button
                key={view}
                type="button"
                aria-pressed={look.view === view}
                onClick={() => setLook(({ request }) => ({ view, request: request + 1 }))}
                className={`${control} aria-pressed:underline aria-pressed:decoration-gold`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={`absolute top-0 right-0 z-1 flex items-center bg-ivory/90 sm:top-auto sm:bottom-0 sm:bg-transparent sm:px-4 lg:pb-6 short:top-0 short:bottom-auto short:px-0 short:pb-0 ${onlyIn3D}`}>
            <button type="button" aria-pressed={showSizes} onClick={() => setShowSizes((on) => !on)} className={control}>
              {showSizes ? 'Hide sizes' : 'Show sizes'}
            </button>
            <button type="button" aria-label="Move closer" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)} className={`${control} text-2xl disabled:opacity-40`}>
              +
            </button>
            <button type="button" aria-label="Move back" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)} className={`${control} text-2xl disabled:opacity-40`}>
              &minus;
            </button>
          </div>
        </div>
      </div>

      <div className="px-5 pt-10 pb-16 sm:px-10">
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-6">
          <h1 className="type-title">Design your sofa</h1>
          {(undo || link !== designToQuery(first)) && (
            <button type="button" onClick={undo ? () => change(undo) : startAgain} className="min-h-12 underline decoration-1 underline-offset-8 hover:underline-offset-4">
              {undo ? 'Undo' : 'Start again'}
            </button>
          )}
        </div>
        <p className="mt-3 text-stone">Choose the shape, set the size, then try it in different fabrics.</p>
        <div className="mt-10 grid gap-10">
          <Choice
            legend="Shape"
            value={design.shape}
            onChange={changeShape}
            options={offered.map((shape) => ({
              value: shape,
              label: shapes[shape].name,
              picture: <ShapeIcon shape={shape} className="h-9" />,
            }))}
          />
          <Range exact label="Width" value={design.width} min={width.min} max={width.max} onChange={(value) => change({ width: value })} />
          {side && (
            <Range
              exact
              label={design.shape === 'u-shaped' ? 'Both sides' : 'Side'}
              value={design.side}
              min={side.min}
              max={side.max}
              onChange={(value) => change({ side: value })}
            />
          )}
          {design.shape === 'l-shaped' && (
            <div className="grid gap-10 sm:grid-cols-2 sm:gap-6">
              <Choice legend="Long section" className="grid-cols-2" value={design.sideOn} onChange={(sideOn) => change({ sideOn })} options={entries({ left: 'Left', right: 'Right' })} />
              <Choice
                legend="Its end"
                className="grid-cols-2"
                value={design.openEnd ? 'open' : 'back'}
                onChange={(end) => change({ openEnd: end === 'open' })}
                options={entries({ back: 'Backed', open: 'Open' })}
              />
            </div>
          )}
          {hasArms && <Choice legend="Arms" value={design.arm} onChange={(arm) => change({ arm })} options={entries(arms)} />}
          <Choice
            legend="Fabric"
            className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3"
            value={design.fabric}
            onChange={(fabric) => change({ fabric, colour: findColour(fabric, design.colour).slug })}
            options={fabricSlugs.map((slug) => ({ value: slug, label: fabrics[slug].name }))}
          />
          <fieldset>
            <legend className="font-medium">
              Colour: <span className="font-normal">{colour.name}</span>
            </legend>
            <div className="mt-3 -ml-1 flex flex-wrap gap-1.5">
              {fabrics[design.fabric].colours.map(({ slug, name: label, hex }) => (
                <label
                  key={slug}
                  className="cursor-pointer border border-transparent p-1 transition-colors duration-200 hover:border-gold/60 has-checked:border-teal has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
                >
                  <input type="radio" name={colourName} value={slug} checked={slug === design.colour} onChange={() => change({ colour: slug })} className="sr-only" />
                  <span className="block size-11" style={{ backgroundColor: hex }} />
                  <span className="sr-only">{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {hasLegs && (
            <Choice
              legend="Legs"
              value={design.leg}
              onChange={(leg) => change({ leg })}
              options={entries(legs).map((option) => ({
                ...option,
                picture: <span className="h-1.5 w-10 outline outline-ivory/60" style={{ backgroundColor: legFinishes[option.value].hex }} />,
              }))}
            />
          )}
          <label className="flex min-h-12 cursor-pointer items-center gap-4">
            <input type="checkbox" checked={design.cushions} onChange={(event) => change({ cushions: event.target.checked })} className="size-6 accent-teal" />
            Add loose cushions
          </label>
        </div>

        <section aria-labelledby="your-sofa" className="mt-12 bg-linen p-6 sm:p-8">
          <h2 id="your-sofa" className="type-title">
            Your sofa
          </h2>
          <dl className="mt-5">
            {describeDesign(design).map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-6 border-t border-teal/20 py-2.5">
                <dt className="text-stone">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 grid gap-3">
            <EnquiryDialog whatsappNumber={whatsappNumber} subject={`My own design, ${name.toLowerCase()}`} choices={describeDesign(design)} path={path} tone="teal">
              Ask about this sofa
            </EnquiryDialog>
            <button type="button" onClick={copy} className="min-h-12 underline decoration-1 underline-offset-8 hover:underline-offset-4">
              Copy a link to this design
            </button>
            <p role="status" className="min-h-7 text-center text-stone">
              {copied === 'yes' && 'Link copied.'}
              {copied === 'failed' && 'Your browser did not allow copying. Copy the address of this page instead.'}
            </p>
          </div>
        </section>
        <p className="mt-6 text-stone">
          This is a drawing to help you decide. Colours vary between screens, and we agree the final sizes with you before we build.
        </p>
      </div>
    </div>
  );
}
