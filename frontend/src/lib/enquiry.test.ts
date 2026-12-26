import { describe, expect, it } from 'vitest';
import { composeMessage, getEnquiryLink, NOTE_LIMIT } from './enquiry';

describe('getEnquiryLink', () => {
  it('opens WhatsApp with a digits-only number and an encoded greeting', () => {
    const link = getEnquiryLink('+00 (000) 000-0000');
    expect(link.href).toMatch(/^https:\/\/wa\.me\/000000000000\?text=Hello%20Sri%20Kumaran/);
    expect(link).toMatchObject({ external: true, label: 'Enquire on WhatsApp' });
  });

  it.each(['', '12345', 'call us'])('leads to the contact page when the number is "%s"', (number) => {
    expect(getEnquiryLink(number)).toEqual({ href: '/contact', label: 'Contact us', external: false });
  });
});

describe('composeMessage', () => {
  const details = { subject: 'Corner sofa', choices: [{ label: 'Width', value: '290 cm' }, { label: 'Fabric', value: 'Velvet, teal' }], link: 'https://example.test/sofas/corner-sofa', name: ' Ravi ', note: ' Will it fit a 90 cm door? ' };

  it('puts every choice on its own line, then the note, the link and the name', () => {
    expect(composeMessage(details)).toBe(
      'Hello Sri Kumaran Furn and Sofas, I would like to ask about this sofa: Corner sofa.\n\n' +
        'Width: 290 cm\nFabric: Velvet, teal\n\nWill it fit a 90 cm door?\n\nSee it here: https://example.test/sofas/corner-sofa\n\nName: Ravi',
    );
  });

  it('leaves no gaps where nothing was typed, and cuts a very long note', () => {
    expect(composeMessage({ ...details, name: ' ', note: '' })).not.toMatch(/\n\n\n|Name/);
    expect(composeMessage({ ...details, choices: [], name: '', note: 'x'.repeat(2000) }).match(/x+/g)!.some((run) => run.length === NOTE_LIMIT)).toBe(true);
  });
});
