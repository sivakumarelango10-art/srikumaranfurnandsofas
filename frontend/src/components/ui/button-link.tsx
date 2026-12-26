import type { EnquiryLink } from '@/lib/enquiry';
import { SiteLink } from './site-link';

const tones = {
  teal: 'button-teal',
  champagne: 'button-champagne',
  outline: 'button-outline',
} as const;
export type ButtonTone = keyof typeof tones;

/** A second colour is drawn across the button like cloth pulled over a frame (see globals.css). */
export const buttonStyle = (tone: ButtonTone) => `button ${tones[tone]}`;

interface ButtonLinkProps {
  href: string;
  tone: ButtonTone;
  children: React.ReactNode;
}

export function ButtonLink({ href, tone, children }: ButtonLinkProps) {
  return (
    <SiteLink href={href} className={buttonStyle(tone)}>
      {children}
    </SiteLink>
  );
}

export function EnquiryButton({ link, tone }: { link: EnquiryLink; tone: ButtonTone }) {
  if (!link.external) {
    return (
      <ButtonLink href={link.href} tone={tone}>
        {link.label}
      </ButtonLink>
    );
  }
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={buttonStyle(tone)}>
      {link.label}
      <span className="sr-only"> (opens WhatsApp in a new tab)</span>
    </a>
  );
}
