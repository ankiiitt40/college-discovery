import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { MarqueeTicker } from '@/components/MarqueeTicker';
import { ToastProvider } from '@/components/Toast';
import dynamic from 'next/dynamic';
import { Providers } from '@/components/QueryProvider';
import { CommandPalette } from '@/components/CommandPalette';
import { SpeedInsights } from '@vercel/speed-insights/next';

const ApplicationDrawer = dynamic(
  () => import('@/components/applications/ApplicationDrawer').then((m) => m.ApplicationDrawer),
  { ssr: false }
);
const CollegeCartDrawer = dynamic(
  () => import('@/components/cart/CollegeCartDrawer').then((m) => m.CollegeCartDrawer),
  { ssr: false }
);

export const metadata: Metadata = {
  title: 'Brightwayz College Finder | Maharashtra MBA Admissions & CAP Cutoffs',
  description: 'Explore Maharashtra’s top MBA colleges. Compare verified placements, fee structures, 7-decimal cutoffs, and upcoming application deadlines.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://colleges.thetoppercentile.co.in'),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#172126]">
        <Providers>
          <ToastProvider>
            <Navbar />
            <MarqueeTicker />
            <CommandPalette />
            <ApplicationDrawer />
            <CollegeCartDrawer />
            <main className="flex-1">{children}</main>
            
            {/* Single Premium Forest Green Footer across entire portal */}
            <footer className="bg-[#123C35] text-white border-t border-white/10 py-12 px-4 sm:px-6 lg:px-8 mt-16">
              <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#E32636] text-white text-xs font-black flex items-center justify-center">
                    BW
                  </div>
                  <span className="text-sm font-bold tracking-tight">Brightwayz</span>
                  <span className="text-xs text-slate-400">• Maharashtra MBA Discovery Portal</span>
                </div>

                <div className="flex items-center gap-6 text-xs text-slate-300">
                  <a href="/colleges" className="hover:text-white transition-colors">Colleges</a>
                  <a href="/cap-admissions" className="hover:text-white transition-colors">CAP Hub</a>
                  <a href="/open-applications" className="hover:text-white transition-colors">Deadlines</a>
                  <a href="https://cetcell.mahacet.org" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                    Official CET Cell
                  </a>
                </div>
              </div>
              <div className="max-w-7xl mx-auto pt-6 mt-6 border-t border-white/10 text-center sm:text-left text-[11px] text-slate-400">
                © {new Date().getFullYear()} Brightwayz. All rights reserved. Real data, zero commercial fabrication.
              </div>
            </footer>
          </ToastProvider>
        </Providers>
        <SpeedInsights />
      </body>
    </html>
  );
}
