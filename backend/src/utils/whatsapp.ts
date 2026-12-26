/**
 * Pure WhatsApp click-to-chat enquiry formatter & URL builder.
 * Customer always reviews and manually sends inside WhatsApp — no automated sends.
 */

export interface WhatsAppMessageFields {
  categoryName?: string | null | undefined;
  modelName?: string | null | undefined;
  referenceCode?: string | null | undefined;
  materialName?: string | null | undefined;
  colorName?: string | null | undefined;
  configurationSummary?: string | null | undefined;
  canonicalProductUrl?: string | null | undefined;
  customerMessage?: string | null | undefined;
}

export interface WhatsAppLinkOutput {
  whatsappUrl: string | null;
  previewMessage: string;
}

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeSingleLine(value: string | null | undefined, maxLen = 200): string | null {
  if (!value) return null;
  const cleaned = value.replace(CONTROL_CHARS_RE, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length === 0) return null;
  return cleaned.slice(0, maxLen);
}

export function sanitizeMultiLine(value: string | null | undefined, maxLen = 1000): string | null {
  if (!value) return null;
  const cleaned = value
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(CONTROL_CHARS_RE, '')
    .trim();
  if (cleaned.length === 0) return null;
  return cleaned.slice(0, maxLen);
}

export function normalizeWhatsAppNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return digits;
}

export function buildCanonicalProductUrl(
  publicSiteUrl: string,
  productPath: string | null | undefined,
): string | null {
  if (!productPath) return null;
  const trimmed = productPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }
  try {
    const base = new URL(publicSiteUrl);
    const resolved = new URL(trimmed, base);
    if (resolved.origin !== base.origin) return null;
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

export function buildWhatsAppEnquiry(
  rawBusinessNumber: string | null | undefined,
  fields: WhatsAppMessageFields,
): WhatsAppLinkOutput {
  const lines: string[] = [
    'Hello Sri Kumaran Furn and Sofas,',
    'I would like to enquire about a sofa configuration:',
  ];

  const bullets: Array<[string, string | null]> = [
    ['Category', sanitizeSingleLine(fields.categoryName, 120)],
    ['Model', sanitizeSingleLine(fields.modelName, 160)],
    ['Reference ID', sanitizeSingleLine(fields.referenceCode, 64)],
    ['Material', sanitizeSingleLine(fields.materialName, 120)],
    ['Colour', sanitizeSingleLine(fields.colorName, 120)],
    ['Configuration', sanitizeSingleLine(fields.configurationSummary, 300)],
    ['Link', sanitizeSingleLine(fields.canonicalProductUrl, 500)],
    ['Note', sanitizeMultiLine(fields.customerMessage, 1000)],
  ];

  const populated = bullets.filter(([, val]) => val !== null);
  if (populated.length > 0) {
    lines.push('');
    for (const [label, val] of populated) {
      lines.push(`• ${label}: ${val}`);
    }
  }

  const previewMessage = lines.join('\n');
  const digits = normalizeWhatsAppNumber(rawBusinessNumber);
  if (!digits) {
    return { whatsappUrl: null, previewMessage };
  }

  const encoded = encodeURIComponent(previewMessage);
  return {
    whatsappUrl: `https://wa.me/${digits}?text=${encoded}`,
    previewMessage,
  };
}
