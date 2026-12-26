'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { buttonStyle, type ButtonTone } from '@/components/ui/button-link';
import { TextLink } from '@/components/ui/text-link';
import { isBackendOff } from '@/lib/config';
import { composeMessage, NOTE_LIMIT, whatsappLink } from '@/lib/enquiry';
import type { CreateEnquiryRequest } from '@/types/api';

interface EnquiryDialogProps {
  whatsappNumber: string;
  subject: string;
  choices: { label: string; value: string }[];
  /** Path on this site that shows the same sofa. */
  path: string;
  referenceCode?: string;
  productId?: string;
  tone: ButtonTone;
  children: React.ReactNode;
}

/**
 * Lets the family see which sofas people ask about. The visitor's name and note are not sent: they go only
 * into the WhatsApp message, which the visitor sends personally.
 */
function record(enquiry: CreateEnquiryRequest) {
  if (isBackendOff()) return;
  fetch('/api/v1/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(enquiry),
    keepalive: true,
  })
    .then((response) => {
      if (!response.ok) console.warn(`The enquiry was not counted (status ${response.status}). WhatsApp is not affected.`);
    })
    .catch((error: unknown) => console.warn('The enquiry was not counted. WhatsApp is not affected.', error));
}

/** An iPhone lays its keyboard over the page. This keeps the form inside the part that can still be seen. */
function useVisibleHeight(dialog: React.RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const visible = window.visualViewport;
    if (!visible) return;
    const fit = () => {
      const style = dialog.current?.style;
      if (!style) return;
      const covered = visible.scale <= 1.01 && window.innerHeight - visible.height > 100;
      style.setProperty('--visible-height', covered ? `${visible.height}px` : '100dvh');
      style.setProperty('--visible-top', covered ? `${visible.offsetTop}px` : '0px');
    };
    visible.addEventListener('resize', fit);
    visible.addEventListener('scroll', fit);
    return () => {
      visible.removeEventListener('resize', fit);
      visible.removeEventListener('scroll', fit);
    };
  }, [dialog]);
}

export function EnquiryDialog({ whatsappNumber, subject, choices, path, referenceCode, productId, tone, children }: EnquiryDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const recorded = useRef('');
  const id = useId();
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [origin, setOrigin] = useState('');
  const message = composeMessage({ subject, choices, link: `${origin}${path}`, name, note });
  const href = whatsappLink(whatsappNumber, message);
  useVisibleHeight(dialog);
  const field = 'mt-2 w-full border border-stone/60 bg-ivory px-4 py-3 text-teal';

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={buttonStyle(tone)}
        onClick={() => {
          setOrigin(window.location.origin);
          dialog.current?.showModal();
        }}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        className="drawer top-(--visible-top,0px) mt-0 mr-0 mb-auto ml-auto h-(--visible-height,100dvh) max-h-none w-full max-w-[34rem] pl-0 scroll-pt-14 scroll-pb-28 overflow-y-auto overscroll-contain bg-ivory text-teal"
        // A click on the darkened page around the drawer lands on the dialog element itself.
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      >
        <div className="flex min-h-full flex-col px-5 pt-6 sm:px-10 sm:pt-8">
          <div className="flex items-start justify-between gap-6">
            <h2 id={`${id}-title`} className="type-title">
              Ask about this sofa
            </h2>
            <button type="button" onClick={() => dialog.current?.close()} className="-mt-1.5 -mr-3 min-h-12 px-3 font-medium">
              Close
            </button>
          </div>
          <label htmlFor={`${id}-note`} className="mt-6 font-medium">
            Your question <span className="font-normal text-stone">(optional)</span>
          </label>
          <textarea
            id={`${id}-note`}
            rows={3}
            maxLength={NOTE_LIMIT}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-describedby={`${id}-count`}
            className={field}
          />
          <p id={`${id}-count`} className="mt-1 text-sm text-stone tabular-nums">
            {NOTE_LIMIT - note.length} characters left
          </p>
          <label htmlFor={`${id}-name`} className="mt-4 font-medium">
            Your name <span className="font-normal text-stone">(optional)</span>
          </label>
          <input id={`${id}-name`} type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="done" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className={field} />
          <h3 className="mt-8 font-medium">Your message</h3>
          <p data-testid="message" className="mt-2 border-l border-gold bg-linen px-5 py-4 wrap-anywhere whitespace-pre-line">
            {message}
          </p>
          <p className="mt-4 text-stone">Nothing is sent until you press send in WhatsApp.</p>
          <div className="bottom-0 mt-auto bg-ivory pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] [@media(min-height:20rem)]:sticky">
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${buttonStyle('teal')} w-full`}
                onClick={() => {
                  const configurationSummary = choices.map(({ label, value }) => `${label}: ${value}`).join('; ').slice(0, 400);
                  // Opening WhatsApp again for the same sofa is still one enquiry.
                  if (recorded.current === `${subject}${configurationSummary}`) return;
                  recorded.current = `${subject}${configurationSummary}`;
                  record({ productId, referenceCode, modelName: subject, configurationSummary, sourcePath: path.slice(0, 300), enquiryChannel: 'whatsapp' });
                }}
              >
                Open WhatsApp
                <span className="sr-only"> in a new tab</span>
              </a>
            ) : (
              <p>
                Our WhatsApp number is not available just now. <TextLink href="/contact">See how to reach us</TextLink>
              </p>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
