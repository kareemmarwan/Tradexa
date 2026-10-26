'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

/* Loads Three.js off the critical path — nothing WebGL touches SSR.
   The CSS gradient below is the fallback while loading or on failure. */
const Scene = dynamic(() => import('./NeuralNetworkScene'), { ssr: false });

export function NeuralNetwork3D() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {/* Atmospheric fallback — visible before the scene fades in / if WebGL fails */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_75%_at_18%_28%,rgba(132,86,252,0.12),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(55%_70%_at_82%_62%,rgba(48,192,240,0.10),transparent_72%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(45%_55%_at_45%_92%,rgba(46,240,200,0.05),transparent_75%)]" />

      {/* 3D neural network */}
      <div className="absolute inset-0">
        <Scene />
      </div>

      {/* Subtle vignette — deepening toward the edges */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_52%,rgba(1,7,20,0.55)_100%)]" />
    </div>
  );
}
