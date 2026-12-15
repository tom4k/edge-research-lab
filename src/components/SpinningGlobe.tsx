'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Globe } from '@/components/Brand';
import { motionAllowed } from '@/lib/motion';

const RAD = Math.PI / 180;
const START_LON = 75; // the brand globe is centred here
const LAT = 15;
const TURN_SECONDS = 90;
const KOTTAYAM = [76.52, 9.59];

// Coastlines from Natural Earth (public domain), as flat [lon, lat, lon, lat, ...] rings.
let landRequest: Promise<number[][]> | null = null;
const loadLand = () =>
  (landRequest ??= fetch('/brand/land.json').then((r) => {
    if (!r.ok) throw new Error(`Globe data: ${r.status}`);
    return r.json();
  }));

/** The brand globe, turning slowly. It stays a still picture if the map cannot load or motion is off. */
export function SpinningGlobe({ className, alt }: { className: string; alt: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let land: number[][] | null = null;
    let frame = 0;
    let last = 0;
    let lon = START_LON;
    let visible = true;
    let stopped = false;

    const draw = () => {
      if (!land) return;
      const size = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
      if (!size) return;
      if (canvas.width !== size) canvas.width = canvas.height = size;
      const r = size / 2;
      const styles = getComputedStyle(canvas);
      const sinLat = Math.sin(LAT * RAD);
      const cosLat = Math.cos(LAT * RAD);

      // Orthographic projection. `front` is positive on the side that faces the viewer.
      const project = (pointLon: number, pointLat: number) => {
        const dLon = (pointLon - lon) * RAD;
        const sin = Math.sin(pointLat * RAD);
        const cos = Math.cos(pointLat * RAD);
        const x = cos * Math.sin(dLon);
        const y = cosLat * sin - sinLat * cos * Math.cos(dLon);
        return { x, y, front: sinLat * sin + cosLat * cos * Math.cos(dLon) };
      };

      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = styles.getPropertyValue('--water');
      ctx.beginPath();
      ctx.arc(r, r, r, 0, 7);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.beginPath();
      for (const ring of land) {
        const points: number[] = [];
        let anyFront = false;
        for (let i = 0; i < ring.length; i += 2) {
          const p = project(ring[i], ring[i + 1]);
          // Points on the far side are moved to the rim, so the coastline closes along the edge.
          const scale = p.front >= 0 ? 1 : 1 / (Math.hypot(p.x, p.y) || 1);
          anyFront ||= p.front >= 0;
          points.push(r + p.x * scale * r, r - p.y * scale * r);
        }
        if (!anyFront) continue;
        ctx.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
        ctx.closePath();
      }
      ctx.fill();

      const home = project(KOTTAYAM[0], KOTTAYAM[1]);
      if (home.front > 0.05) {
        ctx.beginPath();
        ctx.arc(r + home.x * r, r - home.y * r, size * 0.014, 0, 7);
        ctx.fillStyle = '#ff7a0c';
        ctx.fill();
        ctx.lineWidth = size * 0.006;
        ctx.strokeStyle = '#0a1f44';
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      frame = 0;
      if (stopped || !visible || !motionAllowed()) {
        last = 0;
        return;
      }
      // About 30 frames a second is smooth enough at this speed.
      if (!last || now - last > 30) {
        if (last) lon -= ((now - last) / 1000) * (360 / TURN_SECONDS);
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (land && !frame && !stopped) frame = requestAnimationFrame(tick);
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    seen.observe(canvas);
    const resized = new ResizeObserver(draw);
    resized.observe(canvas);
    // Light or dark, and the motion switch, are attributes on <html>.
    const switched = new MutationObserver(() => {
      draw();
      start();
    });
    switched.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });

    loadLand().then(
      (rings) => {
        if (stopped) return;
        land = rings;
        draw();
        setReady(true);
        start();
      },
      (error) => {
        landRequest = null;
        console.warn(error);
      }
    );

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
      switched.disconnect();
    };
  }, []);

  return (
    <div className={`spinning-globe ${className}`} role="img" aria-label={alt}>
      {!ready && <Globe alt="" />}
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
