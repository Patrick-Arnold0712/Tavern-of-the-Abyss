import { useEffect, useState } from 'react';
import { AssetSpec, resolveAssetUrl } from '../config/assetsManifest';

/**
 * Resolves the active URL for a hot-swappable asset (`.png`, `.jpg`, `.gif`, `.mp4`),
 * returning `null` if the file has not yet been placed so components show their placeholder.
 */
export function useAssetUrl(spec: AssetSpec): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    resolveAssetUrl(spec).then((found) => {
      if (active) setUrl(found);
    });
    return () => {
      active = false;
    };
  }, [spec]);

  return url;
}
