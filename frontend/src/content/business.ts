/**
 * Facts about the business. Settings saved in the backend replace the contact details here.
 *
 * Sources: the year came from the family. Everything else is from the business's own Google listing, read on
 * 26 December 2026. Google shows the number as a phone number: the family still has to confirm it is on WhatsApp.
 */
export const business = {
  name: 'Sri Kumaran Furn and Sofas',
  foundedYear: 1999,
  phone: '+91 99940 93379',
  whatsappNumber: '919994093379',
  addressLines: ['4 377, Pannimadai Road', 'Eshwaran Nagar West, Aruna Nagar', 'K Vada, Kurudampalayam', 'Tamil Nadu 641017'],
  address: { street: '4 377, Pannimadai Road, Eshwaran Nagar West, Aruna Nagar, K Vada', town: 'Kurudampalayam', state: 'Tamil Nadu', postcode: '641017' },
  position: { latitude: 11.084769, longitude: 76.934324 },
  googleListing: 'https://www.google.com/maps?cid=9448775185954346713',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=11.084769%2C76.934324',
  googleReviews: { rating: 4.7, count: 18, asOf: 'December 2026' },
} as const;

export interface OpeningTime {
  day: string;
  /** 24-hour clock, India time. */
  opens: string;
  closes: string;
}

/** Starts on Sunday, like JavaScript's own day numbers. */
export const openingTimes: OpeningTime[] = [
  { day: 'Sunday', opens: '09:00', closes: '20:00' },
  { day: 'Monday', opens: '09:00', closes: '21:00' },
  { day: 'Tuesday', opens: '09:00', closes: '20:30' },
  { day: 'Wednesday', opens: '09:00', closes: '21:00' },
  { day: 'Thursday', opens: '09:00', closes: '21:00' },
  { day: 'Friday', opens: '09:00', closes: '21:00' },
  { day: 'Saturday', opens: '09:00', closes: '22:00' },
];

/** What the business does, from its Google description, its listing name and what reviewers there describe. */
export const services = [
  { name: 'Sofas made for you', detail: 'You choose the shape, the size, the fabric and the colour. We build the sofa around them.' },
  { name: 'Old sofas remade', detail: 'Keep the sofa and change it: a new fabric, new filling or a different shape. Send us a photo to start.' },
  { name: 'Mattresses', detail: 'Coir, spring and silk cotton. Tell us the size of the bed.' },
  { name: 'Beds and bed covers', detail: 'Ask us about beds, and covers to go on them.' },
] as const;
