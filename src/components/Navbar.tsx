import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppPage } from '../types/reel';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onStartNew: () => void;
}

const NAV_LINKS: Array<{ id: AppPage; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'examples', label: 'Examples' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({ currentPage, onNavigate, onStartNew }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1c3152] bg-[#060d18]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display shrink-0 cursor-pointer whitespace-nowrap text-lg font-semibold tracking-tight text-white transition-colors hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
        >
          Process Reel
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive =
              currentPage === link.id || (currentPage === 'result' && link.id === 'home');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLink(link.id)}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute right-0 -bottom-[21px] left-0 h-[2px] bg-sky-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartNew();
            }}
            className="hidden shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-sky-400 px-4 py-2 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 md:inline-flex"
          >
            New video
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#1c3152] text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#1c3152] bg-[#0b1628] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive =
                currentPage === link.id || (currentPage === 'result' && link.id === 'home');
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleLink(link.id)}
                  className={`flex h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#122440] text-sky-300'
                      : 'text-slate-300 hover:bg-[#102038] hover:text-white'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartNew();
              }}
              className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-sky-400 px-4 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300"
            >
              New video
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
