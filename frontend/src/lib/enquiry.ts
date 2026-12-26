const GREETING = 'Hello Sri Kumaran Furn and Sofas, I would like to enquire about a sofa.';
export const NOTE_LIMIT = 500;

/** International numbers have 8 to 15 digits, country code included. */
const isDialable = (digits: string) => digits.length >= 8 && digits.length <= 15;

export interface EnquiryLink {
  href: string;
  label: string;
  external: boolean;
}

/** A WhatsApp chat with the message already typed. The visitor still presses send. */
export function whatsappLink(whatsappNumber: string, message: string): string | null {
  const digits = whatsappNumber.replace(/\D/g, '');
  return isDialable(digits) ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}

/** General enquiry link. Without a usable number it leads to the contact page. */
export function getEnquiryLink(whatsappNumber: string): EnquiryLink {
  const href = whatsappLink(whatsappNumber, GREETING);
  return href
    ? { href, label: 'Enquire on WhatsApp', external: true }
    : { href: '/contact', label: 'Contact us', external: false };
}

export interface EnquiryDetails {
  /** What it is about, for example "Corner sofa". */
  subject: string;
  choices: { label: string; value: string }[];
  /** Where the family can see the same thing. */
  link: string;
  name: string;
  note: string;
}

export function composeMessage({ subject, choices, link, name, note }: EnquiryDetails): string {
  const by = name.trim();
  return [
    `Hello Sri Kumaran Furn and Sofas, I would like to ask about this sofa: ${subject}.`,
    choices.map(({ label, value }) => `${label}: ${value}`).join('\n'),
    note.trim().slice(0, NOTE_LIMIT),
    `See it here: ${link}`,
    by && `Name: ${by}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
