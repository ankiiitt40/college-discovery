const fs = require('fs');
const filePath = 'frontend/src/components/FeaturedCollegesGallery.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldImports = `import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { CollegeWithDetails } from '@shared/types/database.types';
import {
  MapPin,
  RotateCw,
  RotateCcw,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  ShieldCheck,
} from 'lucide-react';
import { getIsolatedPlacementReport, getVerifiedCutoff } from '@/lib/verifiedDataSelectors';`;

const newImports = `import React, { useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import { CollegeWithDetails } from '@shared/types/database.types';
import {
  MapPin,
  RotateCw,
  RotateCcw,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  ShieldCheck,
} from 'lucide-react';
import { getIsolatedPlacementReport, getVerifiedCutoff } from '@/lib/verifiedDataSelectors';`;

const oldScroll = `  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  const toggleFlip = (id: string) => {
    setFlippedCards((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const offset = direction === 'left' ? -380 : 380;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };`;

const newScroll = `  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: 'start', dragFree: true });
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  const toggleFlip = (id: string) => {
    setFlippedCards((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);`;

const oldButtons = `        <button
          onClick={() => scroll('left')}
          className="p-2.5 rounded-full bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-[#172126] transition-colors shadow-xs"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => scroll('right')}
          className="p-2.5 rounded-full bg-[#123C35] text-white hover:bg-[#1B544B] transition-colors shadow-xs"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4 text-[#D9F36D]" />
        </button>`;

const newButtons = `        <button
          onClick={scrollPrev}
          className="p-2.5 rounded-full bg-white border border-[#E2DDD2] hover:bg-[#FAF8F5] text-[#172126] transition-colors shadow-xs"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={scrollNext}
          className="p-2.5 rounded-full bg-[#123C35] text-white hover:bg-[#1B544B] transition-colors shadow-xs"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4 text-[#D9F36D]" />
        </button>`;

const oldContainer = `      {/* Horizontal Carousel Container */}
      <div
        ref={scrollContainerRef}
        className="flex items-stretch gap-6 overflow-x-auto pb-6 pt-2 scrollbar-none snap-x snap-mandatory"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >`;

const newContainer = `      {/* Fluid Embla Carousel Container */}
      <div className="overflow-hidden pb-6 pt-2" ref={emblaRef}>
        <div className="flex items-stretch gap-6">`;

const oldEnd = `      </div>
    </div>
  );
}`;

const newEnd = `        </div>
      </div>
    </div>
  );
}`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldImports = oldImports.replace(/\\r\\n/g, '\\n');
const normalizedOldScroll = oldScroll.replace(/\\r\\n/g, '\\n');
const normalizedOldButtons = oldButtons.replace(/\\r\\n/g, '\\n');
const normalizedOldContainer = oldContainer.replace(/\\r\\n/g, '\\n');
const normalizedOldEnd = oldEnd.replace(/\\r\\n/g, '\\n');

if (
  normalizedContent.includes(normalizedOldImports) &&
  normalizedContent.includes(normalizedOldScroll) &&
  normalizedContent.includes(normalizedOldButtons) &&
  normalizedContent.includes(normalizedOldContainer) &&
  normalizedContent.includes(normalizedOldEnd)
) {
  let updated = normalizedContent.replace(normalizedOldImports, newImports);
  updated = updated.replace(normalizedOldScroll, newScroll);
  updated = updated.replace(normalizedOldButtons, newButtons);
  updated = updated.replace(normalizedOldContainer, newContainer);
  updated = updated.replace(normalizedOldEnd, newEnd);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully integrated Embla Carousel into FeaturedCollegesGallery.tsx');
} else {
  console.error('Failed to match Embla target strings in FeaturedCollegesGallery');
}
