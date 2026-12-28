import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { continueRender, delayRender } from 'remotion';

/**
 * Deterministic subtle ballot-paper fiber texture pass on a 2D canvas.
 * Gives tactile cardstock warmth without noisy artifacts or plastic sheen.
 */
export const paintPaperGrain = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  alpha = 0.028,
): void => {
  let state = (seed >>> 0) || 1;
  const nextRand = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  ctx.save();
  // Subtle micro-speckles mimicking heavy uncoated matte cardstock
  const count = Math.floor((w * h) / 420);
  for (let i = 0; i < count; i++) {
    const x = nextRand() * w;
    const y = nextRand() * h;
    const dark = nextRand() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(26, 34, 51, ${alpha * (0.4 + nextRand() * 0.8)})`
      : `rgba(255, 255, 255, ${alpha * 1.4})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
};

/** Helper to draw rounded rectangle paths cleanly on Canvas 2D */
export const roundedRectPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void => {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
};

/**
 * Generates a soft feathered slate-ink contact shadow texture cast onto display glass.
 * Matches editorial ink (#1a2233) so shadows feel cohesive on bright screenshots.
 */
export const createSoftRectShadowTexture = (w = 256, h = 256, radius = 36): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    const padX = w * 0.16;
    const padY = h * 0.16;
    ctx.save();
    ctx.shadowColor = 'rgba(26, 34, 51, 0.48)';
    ctx.shadowBlur = Math.min(w, h) * 0.14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = 'rgba(26, 34, 51, 0.36)';
    roundedRectPath(ctx, padX, padY, w - padX * 2, h - padY * 2, radius);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

/**
 * Hook that builds a high-DPI CanvasTexture and guarantees Google Fonts
 * (Bricolage Grotesque & Atkinson Hyperlegible Next) are fully loaded
 * before Remotion captures any frame.
 */
export const useCardCanvasTexture = (
  id: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture => {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    if (ctx) {
      draw(ctx, width, height);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return { canvas: c, texture: tex };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, width, height]);

  useEffect(() => {
    let cancelled = false;
    const handle = delayRender(`card-tex-${id}`);

    const ensureFontsAndRepaint = async () => {
      try {
        if (typeof document !== 'undefined' && document.fonts) {
          await document.fonts.ready;
          await Promise.allSettled([
            document.fonts.load('800 42px "Bricolage Grotesque"'),
            document.fonts.load('700 32px "Atkinson Hyperlegible Next"'),
            document.fonts.load('500 28px "Atkinson Hyperlegible Next"'),
          ]);
        }
        if (!cancelled) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, width, height);
            draw(ctx, width, height);
            texture.needsUpdate = true;
          }
        }
      } finally {
        continueRender(handle);
      }
    };

    void ensureFontsAndRepaint();

    return () => {
      cancelled = true;
      texture.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, texture, id, width, height]);

  return texture;
};
