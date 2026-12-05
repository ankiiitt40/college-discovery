'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// Elegant SVG representation of the Admissions Constellation with stationary reduced-motion
export function ConstellationFallback({ isReducedMotion = false }: { isReducedMotion?: boolean }) {
  return (
    <div className="w-full h-full min-h-[220px] flex items-center justify-center p-4">
      <div className="relative w-40 h-40 flex items-center justify-center">
        {/* Outer Orbital Ring (Stationary if reduced motion is preferred) */}
        <svg
          viewBox="0 0 160 160"
          className={`w-full h-full ${isReducedMotion ? '' : 'animate-[spin_24s_linear_infinite]'}`}
        >
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="#123C35"
            strokeWidth="1.5"
            strokeDasharray="4 6"
            className="opacity-40"
          />
          <circle cx="80" cy="10" r="4" fill="#123C35" />
          <circle cx="150" cy="80" r="3" fill="#D9F36D" />
          <circle cx="20" cy="110" r="3.5" fill="#123C35" />
        </svg>

        {/* Inner Octahedral Shape */}
        <div className="absolute w-24 h-24 rounded-2xl bg-[#E4EDE6]/80 border border-[#123C35]/25 backdrop-blur-xs flex items-center justify-center rotate-45 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-[#D9F36D] border border-[#123C35]/30 flex items-center justify-center -rotate-45 shadow-xs">
            <span className="text-[11px] font-black text-[#123C35] tracking-tight">TTP</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const DynamicThreeCanvas = dynamic(() => import('./ThreePathwayCanvas'), {
  ssr: false,
  loading: () => <ConstellationFallback />,
});

export function AdmissionPathwayOrb() {
  const [shouldRender, setShouldRender] = useState(false);
  const [hasWebGLError, setHasWebGLError] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setIsReducedMotion(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => {
        setIsReducedMotion(e.matches);
        if (e.matches) setShouldRender(false);
      };
      mediaQuery.addEventListener('change', handleChange);

      // Check WebGL hardware support before attempting to mount canvas
      let webglSupported = false;
      try {
        const canvas = document.createElement('canvas');
        webglSupported = !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
      } catch {
        webglSupported = false;
      }

      if (window.innerWidth >= 1024 && !mediaQuery.matches && webglSupported) {
        setShouldRender(true);
      }

      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, []);

  if (!shouldRender || hasWebGLError || isReducedMotion) {
    return <ConstellationFallback isReducedMotion={isReducedMotion} />;
  }

  return (
    <div className="w-full h-full min-h-[220px]">
      <DynamicThreeCanvas onError={() => setHasWebGLError(true)} />
    </div>
  );
}
