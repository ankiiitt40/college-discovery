const fs = require('fs');
const filePath = 'frontend/src/components/FeaturedCollegesGallery.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Replace imports
content = content.replace(
  "import React, { useRef, useState } from 'react';",
  "import React, { useRef, useState, useCallback } from 'react';\nimport useEmblaCarousel from 'embla-carousel-react';"
);

// Replace scroll functions
const oldScroll = `  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const offset = direction === 'left' ? -380 : 380;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };`;

const newScroll = `  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: 'start', dragFree: true });
  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);
  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);`;

content = content.replace(oldScroll, newScroll);

// Replace button calls
content = content.replace("onClick={() => scroll('left')}", "onClick={scrollPrev}");
content = content.replace("onClick={() => scroll('right')}", "onClick={scrollNext}");

// Replace container ref
content = content.replace("ref={scrollContainerRef}", "ref={emblaRef}");

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated FeaturedCollegesGallery with Embla Carousel');
