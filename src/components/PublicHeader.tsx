import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { FairHarvestLogo } from './FairHarvestLogo';

interface PublicHeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function PublicHeader({ currentPath, onNavigate }: PublicHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (path: string, hashId?: string) => {
    setMobileMenuOpen(false);
    if (hashId && currentPath === '/') {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    onNavigate(path);
    if (hashId) {
      setTimeout(() => {
        const target = document.getElementById(hashId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-[#FAFAF7]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 rounded-md"
        >
          <FairHarvestLogo className="h-8 w-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-[#14532D]">
            FairHarvest AI
          </span>
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700"
        >
          <a
            href="/dashboard/prices"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/dashboard/prices');
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#14532D] hover:underline underline-offset-4 transition-colors"
          >
            Market Prices
          </a>
          <a
            href="/dashboard/calculator"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/dashboard/calculator');
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#14532D] hover:underline underline-offset-4 transition-colors"
          >
            Calculator
          </a>
          <a
            href="/#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/', 'how-it-works');
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#14532D] hover:underline underline-offset-4 transition-colors"
          >
            How It Works
          </a>
          <a
            href="/guides"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/guides');
            }}
            className={`whitespace-nowrap shrink-0 hover:text-[#14532D] hover:underline underline-offset-4 transition-colors ${
              currentPath === '/guides' ? 'text-[#14532D] font-semibold underline' : ''
            }`}
          >
            Guides
          </a>
          <a
            href="/#faq"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/', 'faq');
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#14532D] hover:underline underline-offset-4 transition-colors"
          >
            FAQ
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('/dashboard')}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 focus-visible:ring-offset-2"
          >
            Open Dashboard
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-2">
          <a
            href="/dashboard/prices"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/dashboard/prices');
            }}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            Market Prices
          </a>
          <a
            href="/dashboard/calculator"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/dashboard/calculator');
            }}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            Profit Calculator
          </a>
          <a
            href="/#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/', 'how-it-works');
            }}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            How It Works
          </a>
          <a
            href="/guides"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/guides');
            }}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            Farmer Guides
          </a>
          <a
            href="/#faq"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/', 'faq');
            }}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            FAQ
          </a>
          <button
            type="button"
            onClick={() => handleLinkClick('/dashboard')}
            className="mt-2 w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
          >
            Open Dashboard
          </button>
        </div>
      )}
    </header>
  );
}
