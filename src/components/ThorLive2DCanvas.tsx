import React, { useEffect, useRef, useState } from 'react';
import { ThorMotionController } from '../live2d/ThorMotionController';
import { WebGL2Live2DRenderer } from '../live2d/WebGL2Live2DRenderer';
import { ThorRigConfig } from '../live2d/types';

interface ThorLive2DCanvasProps {
  controller: ThorMotionController;
  watchCup: boolean;
  showDemon: boolean; // false = Normal Drunk Thor (Dialogue), true = Storm Demon (Combat)
}

export const ThorLive2DCanvas: React.FC<ThorLive2DCanvasProps> = ({
  controller,
  watchCup,
  showDemon,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const showDemonRef = useRef(showDemon);
  showDemonRef.current = showDemon;

  // Mouse gaze tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (watchCup) {
        controller.focus(0, -0.85);
        return;
      }
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      controller.focus(nx, ny);
    };

    if (watchCup) {
      controller.focus(0, -0.85);
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [controller, watchCup]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new WebGL2Live2DRenderer(canvas);
    let rafId = 0;
    let lastTime = performance.now();
    let disposed = false;

    fetch('./assets/thor/rig.json')
      .then((res) => res.json())
      .then((rig: ThorRigConfig) => renderer.loadRigTextures(rig))
      .then(() => {
        if (!disposed) setLoaded(true);
      })
      .catch((err) => {
        console.error('Failed to load Thor rig.json:', err);
      });

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const { params, physics } = controller.update(dt);
      renderer.render(params, physics, now / 1000, showDemonRef.current);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [controller]);

  return (
    <div
      id="boss-live2d-container"
      data-live2d-model={showDemon ? 'thor_storm_demon' : 'thor_drunk_mortal'}
      data-live2d-engine="nb3-live2d-studio-webgl2"
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        width={1024}
        height={640}
        className="relative z-10 w-full h-full object-contain"
      />

      {!loaded && (
        <div className="absolute inset-0 z-20 flex items-center justify-center text-xs font-black text-[#00f0ff]">
          加载立绘...
        </div>
      )}
    </div>
  );
};
