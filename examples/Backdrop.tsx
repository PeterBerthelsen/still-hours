'use client';

import { useEffect, useRef } from 'react';

type Player = {
  next(): void;
  previous(): void;
  pause(): void;
  resume(): void;
  destroy(): void;
};

declare global {
  interface Window {
    StillHours?: {
      mount(host: HTMLElement, options: {
        files: string[];
        interval: number;
        fade: number;
        veil: number;
      }): Player;
    };
  }
}

// Load engine.js once as a classic script before mounting the app.
export function Backdrop({ files, interval = 60000, veil = 0.24 }: {
  files: string[];
  interval?: number;
  veil?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const playlist = JSON.stringify(files);
  useEffect(() => {
    const paths: string[] = JSON.parse(playlist);
    if (!host.current || !window.StillHours || !paths.length) return;
    const player = window.StillHours.mount(host.current, {
      files: paths, interval, veil, fade: 1600,
    });
    return () => player.destroy();
  }, [playlist, interval, veil]);

  return <div ref={host} aria-hidden="true" style={{
    position: 'fixed', inset: 0, pointerEvents: 'none', background: '#233644',
  }} />;
}
