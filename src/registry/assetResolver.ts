import { useEffect, useState } from 'react';
import { useKeyedSprite, useWhiteKeyedSprite, useKeyedVfxSprite } from '../hooks/useKeyedSprite';

/**
 * Built-in Dark Parchment Rune Placeholder SVG (Data URI)
 * Returned automatically whenever a newly registered plugin's art file is not yet
 * placed under `public/assets/`, ensuring zero broken images or runtime errors!
 */
export function createParchmentPlaceholderDataUri(label: string, accent = '#ffb703'): string {
  const safeLabel = label.replace(/[<>&"']/g, '').slice(0, 14);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="420" viewBox="0 0 320 420">
    <defs>
      <radialGradient id="g" cx="50%" cy="45%" r="65%">
        <stop offset="0%" stop-color="#29221d"/>
        <stop offset="100%" stop-color="#0d0a08"/>
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="312" height="412" rx="10" fill="url(#g)" stroke="#09090b" stroke-width="6"/>
    <rect x="14" y="14" width="292" height="392" rx="6" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="8 6" opacity="0.65"/>
    <circle cx="160" cy="175" r="56" fill="none" stroke="${accent}" stroke-width="3" opacity="0.75"/>
    <text x="160" y="192" text-anchor="middle" fill="${accent}" font-family="serif" font-size="46" font-weight="bold">ᚦ</text>
    <rect x="28" y="292" width="264" height="44" fill="#d6cbb5" stroke="#09090b" stroke-width="3"/>
    <text x="160" y="320" text-anchor="middle" fill="#09090b" font-family="sans-serif" font-size="18" font-weight="900">${safeLabel}</text>
    <text x="160" y="372" text-anchor="middle" fill="#a8a29e" font-family="monospace" font-size="11">PLACEHOLDER · DROP ART IN public/assets/</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Resolves a shorthand plugin image path (e.g. 'cards/card_24.png', 'items/relics/relic_01.png')
 * into a full Vite public URL under `/assets/...`.
 * Also generates automatic `.jpg` / `.png` fallback candidates.
 */
export function resolvePluginAssetCandidates(imagePath?: string): string[] {
  if (!imagePath) return [];
  if (imagePath.startsWith('data:') || imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return [imagePath];
  }
  const normalized = imagePath.startsWith('./assets/')
    ? imagePath
    : imagePath.startsWith('/assets/')
    ? `.${imagePath}`
    : imagePath.startsWith('/')
    ? `.${imagePath}`
    : `./assets/${imagePath.replace(/^public\/assets\//, '')}`;

  const candidates = [normalized];
  if (normalized.endsWith('.png')) {
    candidates.push(normalized.replace(/\.png$/, '.jpg'));
  } else if (normalized.endsWith('.jpg')) {
    candidates.push(normalized.replace(/\.jpg$/, '.png'));
  }
  return candidates;
}

const probeCache = new Map<string, Promise<string | null>>();

async function probeImageCandidates(candidates: string[]): Promise<string | null> {
  const key = candidates.join('|');
  if (probeCache.has(key)) return probeCache.get(key)!;

  const job = (async () => {
    for (const url of candidates) {
      if (url.startsWith('data:')) return url;
      try {
        const res = await fetch(url, { method: 'HEAD' });
        if (res.ok && (res.headers.get('content-type') || '').toLowerCase().startsWith('image/')) {
          return url;
        }
      } catch {
        // Try next candidate
      }
    }
    return null;
  })();

  probeCache.set(key, job);
  return job;
}

export type KeyingMode = 'none' | 'black_solid' | 'black_glass' | 'white_cutout' | 'vfx_additive';

/**
 * Universal Plugin Asset Hook:
 * 1. Resolves shorthand `image` paths under `public/assets/` (with automatic .png/.jpg fallback)
 * 2. Applies unified offscreen Canvas keying (pure black removal / white cutout / VFX luminance-to-alpha)
 * 3. Smoothly falls back to a dark-parchment rune placeholder if the art file hasn't been dropped in yet!
 */
export function usePluginAsset(
  imagePath: string | undefined,
  options?: {
    keying?: KeyingMode;
    fallbackLabel?: string;
    fallbackAccent?: string;
  }
): { url: string; isPlaceholder: boolean } {
  const keying = options?.keying ?? 'none';
  const fallbackLabel = options?.fallbackLabel ?? '归墟秘藏';
  const fallbackAccent = options?.fallbackAccent ?? '#ffb703';

  const [rawUrl, setRawUrl] = useState<string | null>(null);
  const [probed, setProbed] = useState(false);

  useEffect(() => {
    let active = true;
    const candidates = resolvePluginAssetCandidates(imagePath);
    if (candidates.length === 0) {
      setRawUrl(null);
      setProbed(true);
      return;
    }
    probeImageCandidates(candidates).then((found) => {
      if (active) {
        setRawUrl(found);
        setProbed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [imagePath]);

  const blackSolidUrl = useKeyedSprite(keying === 'black_solid' ? rawUrl : null, false);
  const blackGlassUrl = useKeyedSprite(keying === 'black_glass' ? rawUrl : null, true);
  const whiteCutoutUrl = useWhiteKeyedSprite(keying === 'white_cutout' ? rawUrl : null, 960);
  const vfxAdditiveUrl = useKeyedVfxSprite(keying === 'vfx_additive' ? rawUrl : null);

  let resolved: string | null = rawUrl;
  if (keying === 'black_solid') resolved = blackSolidUrl ?? rawUrl;
  else if (keying === 'black_glass') resolved = blackGlassUrl ?? rawUrl;
  else if (keying === 'white_cutout') resolved = whiteCutoutUrl ?? rawUrl;
  else if (keying === 'vfx_additive') resolved = vfxAdditiveUrl ?? rawUrl;

  if (!resolved && probed) {
    return {
      url: createParchmentPlaceholderDataUri(fallbackLabel, fallbackAccent),
      isPlaceholder: true,
    };
  }

  return {
    url: resolved ?? createParchmentPlaceholderDataUri(fallbackLabel, fallbackAccent),
    isPlaceholder: !resolved,
  };
}
