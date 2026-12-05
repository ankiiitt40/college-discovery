'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface TickerItem {
  id: string;
  badge: string;
  text: string;
  linkUrl: string;
}

export function MarqueeTicker() {
  const pathname = usePathname();
  const [tickerItems, setTickerItems] = useState<TickerItem[]>([
    {
      id: '1',
      badge: 'CAP 2024-25',
      text: 'DTE Maharashtra CAP admissions Round 1 cutoff analysis is now live',
      linkUrl: '/cap-admissions',
    },
    {
      id: '2',
      badge: 'PGDM DEADLINE',
      text: 'WeSchool Welingkar Phase 2 applications close on 31 January',
      linkUrl: '/open-applications',
    },
    {
      id: '3',
      badge: 'AUDITED CTC',
      text: 'JBIMS Mumbai 2024 placement verified at ₹28.02 LPA average',
      linkUrl: '/colleges/jbims-mumbai',
    },
  ]);

  useEffect(() => {
    fetch('/api/public/ticker')
      .then((res) => res.json())
      .then((data) => {
        if (data.tickers && data.tickers.length > 0) {
          setTickerItems(data.tickers);
        }
      })
      .catch(() => {});
  }, []);

  // Do not render ticker on admin pages to keep operations workspace clean
  if (pathname.startsWith('/admin')) {
    return null;
  }

  const loopList = [...tickerItems, ...tickerItems];

  return (
    <div className="w-full pt-28 pb-2 bg-[#F7F5EF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-[#123C35] text-white text-[11px] font-medium rounded-2xl py-2 px-3 shadow-sm border border-[#123C35]/20 overflow-hidden flex items-center">
          
          {/* Subtle Tag */}
          <div className="flex-shrink-0 flex items-center gap-2 pr-3.5 border-r border-white/20">
            <span className="w-2 h-2 rounded-full bg-[#D9F36D] animate-pulse"></span>
            <span className="font-semibold tracking-wider uppercase text-[10px] text-[#D9F36D]">
              Admissions Wire
            </span>
          </div>

          {/* Smooth Scrolling Strip */}
          <div className="overflow-hidden whitespace-nowrap relative flex-1 pl-4 pause-marquee">
            <div className="inline-block animate-marquee">
              {loopList.map((item, idx) => (
                <span key={`${item.id}-${idx}`} className="inline-flex items-center gap-2.5 mx-6">
                  <span className="px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider bg-white/10 text-white border border-white/15">
                    {item.badge}
                  </span>
                  {item.linkUrl ? (
                    <Link href={item.linkUrl} className="text-[#E4EDE6] hover:text-white transition-colors">
                      {item.text}
                    </Link>
                  ) : (
                    <span className="text-[#E4EDE6]">{item.text}</span>
                  )}
                  <span className="text-white/30 text-xs">/</span>
                </span>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
