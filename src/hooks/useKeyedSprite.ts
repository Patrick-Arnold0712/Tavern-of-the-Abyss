import { useEffect, useState } from 'react';

const keyedCache = new Map<string, Promise<string>>();

/**
 * Converts a black-background JPG prop (`slop_bucket.jpg`, `base_ice.jpg`, `soul_cup.jpg`)
 * into a crisp, SOLID transparent PNG data URL via an offscreen canvas:
 * 1. Flood-fills from the 4 outer corners to remove ONLY exterior black background pixels
 *    (so dark interior ink outlines & iron bands stay 100% solid and opaque!).
 * 2. Soft-feathers edge pixels for smooth anti-aliased integration.
 * 3. Auto-crops empty margins so the object's base rests flush on the bar contact shadow!
 */
function keyOutBlackBackground(url: string, isGlass: boolean): Promise<string> {
  const cacheKey = `${url}::${isGlass ? 'glass' : 'solid'}`;
  if (keyedCache.has(cacheKey)) {
    return keyedCache.get(cacheKey)!;
  }

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        // Downscale oversized 2K prop textures to crisp 512px max for instant processing & sharp rendering
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // 1. Adaptive exterior flood-fill: sample the 4 outer corners to adapt cleanly to both
        //    pure #000000 backgrounds (mixing_vessel) and #0a0a0a~#141414 JPEG dark backgrounds (charcoal)!
        const cornerIndices = [
          0,
          (w - 1) * 4,
          (h - 1) * w * 4,
          ((h - 1) * w + (w - 1)) * 4,
        ];
        let cornerMax = 0;
        for (const cp of cornerIndices) {
          cornerMax = Math.max(cornerMax, data[cp], data[cp + 1], data[cp + 2]);
        }
        // Keep threshold ultra-tight (7) on true #000000 backgrounds so dark cast-iron vessels stay 100% solid!
        const bgThreshold =
          cornerMax <= 3 ? 7 : Math.min(24, Math.max(12, cornerMax + 9));
        const featherMax = bgThreshold + 10;

        const visited = new Uint8Array(w * h);
        const isExteriorBg = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const trySeed = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          const p = idx * 4;
          const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
          if (maxC <= bgThreshold) {
            visited[idx] = 1;
            isExteriorBg[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
          trySeed(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const cx = idx % w;
          const cy = (idx - cx) / w;

          if (cx > 0) trySeed(cx - 1, cy);
          if (cx < w - 1) trySeed(cx + 1, cy);
          if (cy > 0) trySeed(cx, cy - 1);
          if (cy < h - 1) trySeed(cx, cy + 1);
        }

        // 2. Apply alpha & find tight non-transparent bounding box for grounding
        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;

        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const maxC = Math.max(r, g, b);

          if (isExteriorBg[i]) {
            data[p + 3] = 0;
          } else if (isGlass) {
            // For crystal glass: dark interior cavities become subtly translucent so wood & liquid shine through
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            const glassAlpha = Math.min(255, Math.round(Math.max(45, luma * 2.15)));
            data[p + 3] = glassAlpha;
          } else {
            // Soft feather pixels adjacent to exterior background
            const cx = i % w;
            const cy = (i - cx) / w;
            const touchesBg =
              (cx > 0 && isExteriorBg[i - 1]) ||
              (cx < w - 1 && isExteriorBg[i + 1]) ||
              (cy > 0 && isExteriorBg[i - w]) ||
              (cy < h - 1 && isExteriorBg[i + w]);
            if (touchesBg && maxC < featherMax) {
              data[p + 3] = Math.round(((maxC - bgThreshold) / 12) * 235);
            }
          }

          if (data[p + 3] > 24) {
            const cx = i % w;
            const cy = (i - cx) / w;
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;
          }
        }

        ctx.putImageData(imgData, 0, 0);

        // 3. Auto-crop tight around the prop so bottom rests directly on wood table
        if (maxX > minX && maxY > minY) {
          const pad = 4;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + pad * 2);

          const out = document.createElement('canvas');
          out.width = sw;
          out.height = sh;
          const octx = out.getContext('2d');
          if (octx) {
            octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            resolve(out.toDataURL('image/png'));
            return;
          }
        }

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });

  keyedCache.set(cacheKey, job);
  return job;
}

/**
 * React hook returning an auto-cropped, exterior-black-keyed transparent PNG data URL
 * so solid wooden/metal props stay 100% opaque while their black studio backdrop vanishes.
 */
/**
 * Converts a pure-black-background additive VFX sprite (ice shards, flame burst,
 * frost vortex, speed lines, lightning arcs, rune circle, smoke cloud) into a
 * true transparent PNG using luminance-to-alpha so BOTH exterior and enclosed
 * interior black gaps become 100% transparent — works flawlessly inside Framer Motion
 * containers with opacity/scale/rotate without CSS blend-mode isolation bugs!
 */
function keyOutVfxAdditive(url: string): Promise<string> {
  const cacheKey = `${url}::vfx`;
  if (keyedCache.has(cacheKey)) {
    return keyedCache.get(cacheKey)!;
  }

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;

        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const maxC = Math.max(r, g, b);
          if (maxC <= 18) {
            data[p + 3] = 0;
          } else {
            const norm = Math.min(1, (maxC - 18) / 140);
            const alpha = Math.round(Math.pow(norm, 0.76) * 255);
            const boost = 255 / Math.max(maxC, 80);
            data[p] = Math.min(255, Math.round(r * Math.min(boost, 1.45)));
            data[p + 1] = Math.min(255, Math.round(g * Math.min(boost, 1.45)));
            data[p + 2] = Math.min(255, Math.round(b * Math.min(boost, 1.45)));
            data[p + 3] = alpha;

            if (alpha > 24) {
              const cx = i % w;
              const cy = (i - cx) / w;
              if (cx < minX) minX = cx;
              if (cx > maxX) maxX = cx;
              if (cy < minY) minY = cy;
              if (cy > maxY) maxY = cy;
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);

        // Auto-crop empty transparent margins so 16:9 VFX sprites center & scale cleanly!
        if (maxX > minX && maxY > minY) {
          const pad = 4;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
          const cropped = document.createElement('canvas');
          cropped.width = sw;
          cropped.height = sh;
          const cctx = cropped.getContext('2d');
          if (cctx) {
            cctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            resolve(cropped.toDataURL('image/png'));
            return;
          }
        }
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });

  keyedCache.set(cacheKey, job);
  return job;
}

export function useKeyedVfxSprite(url: string | null): string | null {
  const [keyed, setKeyed] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!url) {
      setKeyed(null);
      return;
    }
    keyOutVfxAdditive(url).then((result) => {
      if (active) setKeyed(result);
    });
    return () => {
      active = false;
    };
  }, [url]);

  return keyed;
}

/**
 * Converts a pure-white-background dark-ink comic character sprite into a razor-sharp
 * transparent PNG via 4-edge exterior flood-fill + anti-aliased white-fringe removal
 * + tight auto-crop (so interior white beard/teeth/glowing eyes stay 100% opaque!).
 */
function keyOutWhiteBackground(url: string, maxDim = 960): Promise<string> {
  const cacheKey = `${url}::white::${maxDim}`;
  if (keyedCache.has(cacheKey)) {
    return keyedCache.get(cacheKey)!;
  }

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const visited = new Uint8Array(w * h);
        const isExteriorBg = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const isPureWhiteSeed = (p: number) => {
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          return minC >= 244 && maxC - minC <= 10;
        };

        const isNearWhite = (p: number) => {
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          return minC >= 224 && maxC - minC <= 26;
        };

        const trySeed = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          if (isNearWhite(idx * 4)) {
            visited[idx] = 1;
            isExteriorBg[idx] = 1;
            queue[tail++] = idx;
          }
        };

        // Seed 1: All 4 outer edges (guaranteed exterior background)
        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
          trySeed(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const cx = idx % w;
          const cy = (idx - cx) / w;
          if (cx > 0) trySeed(cx - 1, cy);
          if (cx < w - 1) trySeed(cx + 1, cy);
          if (cy > 0) trySeed(cx, cy - 1);
          if (cy < h - 1) trySeed(cx, cy + 1);
        }

        // Seed 2: Smart Enclosed White-Hole Removal (needle eyes, chain/feather/thread gaps)
        // Protects glowing eye cores by checking component size AND verifying border isn't colorful emissive glow!
        const holeChecked = new Uint8Array(w * h);
        const compPixels: number[] = [];
        const compQueue = new Int32Array(w * h);

        for (let i = 0; i < w * h; i++) {
          if (visited[i] || holeChecked[i]) continue;
          if (!isPureWhiteSeed(i * 4)) continue;

          compPixels.length = 0;
          let cHead = 0;
          let cTail = 0;
          holeChecked[i] = 1;
          compQueue[cTail++] = i;
          let borderTotal = 0;
          let glowBorder = 0;

          while (cHead < cTail) {
            const cur = compQueue[cHead++];
            compPixels.push(cur);
            const cx = cur % w;
            const cy = (cur - cx) / w;

            const neighbors = [
              cx > 0 ? cur - 1 : -1,
              cx < w - 1 ? cur + 1 : -1,
              cy > 0 ? cur - w : -1,
              cy < h - 1 ? cur + w : -1,
            ];
            for (const nb of neighbors) {
              if (nb < 0 || visited[nb]) continue;
              const np = nb * 4;
              if (isNearWhite(np)) {
                if (!holeChecked[nb]) {
                  holeChecked[nb] = 1;
                  compQueue[cTail++] = nb;
                }
              } else {
                borderTotal++;
                const nr = data[np];
                const ng = data[np + 1];
                const nbVal = data[np + 2];
                const chroma = Math.max(nr, ng, nbVal) - Math.min(nr, ng, nbVal);
                const maxCh = Math.max(nr, ng, nbVal);
                // Glowing cyan/green/orange eye or flame halo has high chroma & brightness
                if (chroma >= 42 && maxCh >= 130) {
                  glowBorder++;
                }
              }
            }
          }

          const isGlowHighlight = borderTotal > 0 && glowBorder / borderTotal >= 0.22;
          // Only remove enclosed white hole if it is NOT a glowing eye/highlight core and large enough to be a true gap
          if (!isGlowHighlight && compPixels.length >= 140) {
            for (const px of compPixels) {
              isExteriorBg[px] = 1;
              visited[px] = 1;
            }
          }
        }

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;

        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          if (isExteriorBg[i]) {
            data[p + 3] = 0;
            continue;
          }

          // Anti-alias & de-fringe pixels touching the white exterior background
          const cx = i % w;
          const cy = (i - cx) / w;
          const touchesBg =
            (cx > 0 && isExteriorBg[i - 1]) ||
            (cx < w - 1 && isExteriorBg[i + 1]) ||
            (cy > 0 && isExteriorBg[i - w]) ||
            (cy < h - 1 && isExteriorBg[i + w]);

          if (touchesBg) {
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            const chroma = Math.max(r, g, b) - Math.min(r, g, b);
            if (luma > 135 && chroma < 35) {
              // Convert light grey anti-aliased edge pixel to semi-transparent dark ink (eliminates white halo!)
              const inkAlpha = Math.max(0, Math.min(255, Math.round(((245 - luma) / 110) * 255)));
              data[p] = 12;
              data[p + 1] = 10;
              data[p + 2] = 14;
              data[p + 3] = inkAlpha;
            }
          }

          if (data[p + 3] > 24) {
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;
          }
        }

        ctx.putImageData(imgData, 0, 0);

        if (maxX > minX && maxY > minY) {
          const pad = 6;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
          const out = document.createElement('canvas');
          out.width = sw;
          out.height = sh;
          const octx = out.getContext('2d');
          if (octx) {
            octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            resolve(out.toDataURL('image/png'));
            return;
          }
        }

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });

  keyedCache.set(cacheKey, job);
  return job;
}

export function useWhiteKeyedSprite(url: string | null, maxDim = 960): string | null {
  const [keyedUrl, setKeyedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setKeyedUrl(null);
      return;
    }
    let active = true;
    keyOutWhiteBackground(url, maxDim).then((res) => {
      if (active) setKeyedUrl(res);
    });
    return () => {
      active = false;
    };
  }, [url, maxDim]);

  return keyedUrl;
}

export function useKeyedSprite(url: string | null, isGlass = false): string | null {
  const [keyedUrl, setKeyedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setKeyedUrl(null);
      return;
    }
    let active = true;
    keyOutBlackBackground(url, isGlass).then((res) => {
      if (active) setKeyedUrl(res);
    });
    return () => {
      active = false;
    };
  }, [url, isGlass]);

  return keyedUrl;
}
