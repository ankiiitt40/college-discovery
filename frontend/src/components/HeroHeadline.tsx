'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface HeroHeadlineProps {
  primaryText?: string;
  italicText?: string;
}

export function HeroHeadline({
  primaryText = 'Find your college.',
  italicText = 'Shape your future.',
}: HeroHeadlineProps) {
  const containerRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Respect reduced motion
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const lines = el.querySelectorAll('.headline-line');
    gsap.fromTo(
      lines,
      {
        y: 28,
        opacity: 0,
        clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)',
      },
      {
        y: 0,
        opacity: 1,
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
        duration: 0.9,
        stagger: 0.15,
        ease: 'power3.out',
      }
    );
  }, []);

  return (
    <h1
      ref={containerRef}
      className="text-5xl sm:text-6xl md:text-7xl lg:text-[76px] font-bold text-[#123C35] tracking-tight leading-[1.04]"
    >
      <span className="headline-line block will-change-transform">{primaryText}</span>
      <span className="headline-line block font-serif italic font-normal text-[#172126] will-change-transform">
        {italicText}
      </span>
    </h1>
  );
}
