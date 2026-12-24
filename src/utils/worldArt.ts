import { WorldId } from '../game/types';

export interface WorldPhotoAtlasEntry {
  url: string;
  credit: string;
  alt: string;
  /** Archival cartographic CSS filter applied over the real photograph */
  atlasFilter: string;
  /** Battlefield horizon crop CSS filter */
  battleFilter: string;
  /** Cartographic ink wash gradient overlay */
  cartoTint: string;
  /** Contour line stroke hex */
  contourHex: string;
  /** Fallback gradient when offline or blocked */
  fallbackGradient: string;
}

/**
 * Curated open-license real-world landscape photographs (Wikimedia Commons / Unsplash)
 * graded as archival cartographic atlas maps. Every consumer MUST pair with
 * crossOrigin="anonymous", referrerPolicy="no-referrer", and onError fallback to
 * fallbackGradient so offline runs never show broken image frames.
 */
export const WORLD_PHOTO_ATLAS: Record<WorldId, WorldPhotoAtlasEntry> = {
  // World 1 · Meridian Concourse — Arched stone railway viaduct in misty highland valley (Glenfinnan Viaduct)
  'world-1': {
    url: 'https://images.unsplash.com/photo-1505832018823-50331d70d237?auto=format&fit=crop&w=1600&q=80',
    credit: 'Highland Stone Viaduct Survey Archive',
    alt: 'Arched stone railway viaduct spanning a misty highland valley for Meridian Concourse',
    atlasFilter: 'sepia(0.38) contrast(1.08) saturate(0.95) brightness(0.86)',
    battleFilter: 'sepia(0.34) contrast(1.08) brightness(0.58)',
    cartoTint:
      'linear-gradient(180deg, rgba(44,32,18,0.34) 0%, rgba(196,154,74,0.16) 52%, rgba(16,20,30,0.68) 100%)',
    contourHex: '#E2C275',
    fallbackGradient:
      'radial-gradient(ellipse at 50% 25%, #6B522D 0%, #31271B 50%, #141925 100%)',
  },
  // World 2 · Aurelia of the Sunken Tides — Sunlit Mediterranean coastal cliffs & sea-carved stone harbor
  'world-2': {
    url: 'https://images.unsplash.com/photo-1533104816931-20fa691ff6ca?auto=format&fit=crop&w=1600&q=80',
    credit: 'Aegean & Mediterranean Coastal Survey Archive',
    alt: 'Sunlit limestone sea cliffs and turquoise coastal waters for Aurelia of the Sunken Tides',
    atlasFilter: 'contrast(1.08) saturate(1.05) hue-rotate(-6deg) brightness(0.84)',
    battleFilter: 'contrast(1.06) saturate(0.95) brightness(0.54)',
    cartoTint:
      'linear-gradient(180deg, rgba(14,72,88,0.38) 0%, rgba(94,234,212,0.12) 50%, rgba(10,24,36,0.72) 100%)',
    contourHex: '#7DD3FC',
    fallbackGradient:
      'radial-gradient(ellipse at 50% 25%, #1D6E7A 0%, #123D4E 52%, #0B1B29 100%)',
  },
  // World 3 · Cinderveil Caldera — Icelandic volcanic basalt & glowing lava fissures
  'world-3': {
    url: 'https://images.unsplash.com/photo-1619266465172-02a857c3556d?auto=format&fit=crop&w=1600&q=80',
    credit: 'Icelandic Caldera Survey Archive',
    alt: 'Dark volcanic basalt terrain veined with glowing magma fissures for Cinderveil Caldera',
    atlasFilter: 'sepia(0.24) contrast(1.16) saturate(1.18) brightness(0.80)',
    battleFilter: 'sepia(0.22) contrast(1.14) brightness(0.52)',
    cartoTint:
      'linear-gradient(180deg, rgba(64,22,12,0.42) 0%, rgba(234,88,12,0.16) 52%, rgba(20,12,16,0.76) 100%)',
    contourHex: '#FB923C',
    fallbackGradient:
      'radial-gradient(ellipse at 50% 25%, #7C2D12 0%, #3E1810 52%, #171216 100%)',
  },
  // World 4 · Sylvanglass Canopy — Ancient moss-draped emerald redwood rainforest
  'world-4': {
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1600&q=80',
    credit: 'Old-Growth Temperate Canopy Archive',
    alt: 'Ancient misty emerald redwood rainforest canopy for Sylvanglass Canopy',
    atlasFilter: 'contrast(1.08) saturate(1.05) brightness(0.82)',
    battleFilter: 'contrast(1.08) saturate(0.96) brightness(0.50)',
    cartoTint:
      'linear-gradient(180deg, rgba(16,48,34,0.38) 0%, rgba(110,231,183,0.12) 50%, rgba(12,24,20,0.74) 100%)',
    contourHex: '#A7F3D0',
    fallbackGradient:
      'radial-gradient(ellipse at 50% 25%, #1F5B3D 0%, #143627 52%, #0E1B18 100%)',
  },
};

export const WORLD_BACKDROP_IMAGES: Record<WorldId, string> = {
  'world-1': WORLD_PHOTO_ATLAS['world-1'].url,
  'world-2': WORLD_PHOTO_ATLAS['world-2'].url,
  'world-3': WORLD_PHOTO_ATLAS['world-3'].url,
  'world-4': WORLD_PHOTO_ATLAS['world-4'].url,
};

export const WORLD_FALLBACK_GRADIENTS: Record<WorldId, string> = {
  'world-1': WORLD_PHOTO_ATLAS['world-1'].fallbackGradient,
  'world-2': WORLD_PHOTO_ATLAS['world-2'].fallbackGradient,
  'world-3': WORLD_PHOTO_ATLAS['world-3'].fallbackGradient,
  'world-4': WORLD_PHOTO_ATLAS['world-4'].fallbackGradient,
};
