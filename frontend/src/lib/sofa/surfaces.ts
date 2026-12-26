import type { FabricSlug, Leg } from './options';

/** How each fabric behaves in light. The live 3D view and the still pictures both read this. */
export interface Surface {
  /** Size of one repeat of the texture, in metres. */
  tile: number;
  /** How deep the weave or grain looks. */
  relief: number;
  roughness: number;
  /** The pale glow at the edges of brushed cloth. */
  sheen: number;
  /** Polish on top, for leathers. */
  polish: number;
  /** Tone shifts where the pile has been brushed. */
  nap: boolean;
}

export const surfaces: Record<FabricSlug, Surface> = {
  velvet: { tile: 0.3, relief: 0.3, roughness: 0.72, sheen: 1, polish: 0, nap: true },
  chenille: { tile: 0.12, relief: 0.8, roughness: 0.92, sheen: 0.45, polish: 0, nap: false },
  boucle: { tile: 0.2, relief: 0.65, roughness: 1, sheen: 0.3, polish: 0, nap: false },
  linen: { tile: 0.13, relief: 0.8, roughness: 0.95, sheen: 0.15, polish: 0, nap: false },
  leather: { tile: 0.16, relief: 0.45, roughness: 0.46, sheen: 0, polish: 0.22, nap: false },
  leatherette: { tile: 0.16, relief: 0.4, roughness: 0.4, sheen: 0, polish: 0.12, nap: false },
  suede: { tile: 0.28, relief: 0.35, roughness: 0.95, sheen: 0.7, polish: 0, nap: true },
};

export const legFinishes: Record<Leg, { hex: string; roughness: number; metalness: number }> = {
  walnut: { hex: '#4b2b14', roughness: 0.45, metalness: 0 },
  brass: { hex: '#b98a42', roughness: 0.28, metalness: 1 },
  black: { hex: '#16181a', roughness: 0.5, metalness: 0.4 },
};
