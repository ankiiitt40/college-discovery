import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { getAllTickersAsync } from '@backend/services/adminCmsService';

export const revalidate = 60;

const getCachedPublicTickers = unstable_cache(
  async () => {
    const allTickers = await getAllTickersAsync();
    return allTickers.filter((t) => t.isActive);
  },
  ['public-active-tickers'],
  { revalidate: 60, tags: ['public-ticker'] }
);

export async function GET() {
  try {
    const publishedTickers = await getCachedPublicTickers();
    return NextResponse.json({ tickers: publishedTickers });
  } catch {
    return NextResponse.json({ tickers: [] });
  }
}
