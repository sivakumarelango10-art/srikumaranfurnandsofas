// What the pages work with. src/lib/api/from-api.ts turns backend responses into these.

export interface MediaAsset {
  id: string;
  url: string;
  altText: string;
}

export interface MaterialColour {
  id: string;
  name: string;
  swatchHex: string;
}

export interface Material {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  care: string | null;
  texture: MediaAsset | null;
  variants: MaterialColour[];
}

export interface SofaModelSummary {
  id: string;
  slug: string;
  name: string;
  referenceCode: string;
  categorySlug: string | null;
  categoryName: string | null;
  coverImage: MediaAsset | null;
}

export interface SofaModel extends SofaModelSummary {
  description: string | null;
  photos: MediaAsset[];
  /** For example "Width: 220 cm". */
  details: { label: string; value: string }[];
  fabrics: { id: string; name: string; colour: string | null; hex: string | null }[];
}

export interface CustomerProject {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  photos: MediaAsset[];
  categoryName: string | null;
  materialName: string | null;
  colourName: string | null;
  coverImage: MediaAsset;
}

export interface Testimonial {
  id: string;
  quote: string;
  customerDisplayName: string | null;
}

export interface SiteContentPublic {
  foundedYear: number;
  whatsappNumber: string;
  contact: {
    phone: string;
    email: string | null;
    addressLines: readonly string[];
    /** One line from the backend, which replaces the week in content/business.ts. */
    openingHours: string | null;
  };
}
