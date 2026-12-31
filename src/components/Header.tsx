import React, { useState } from 'react';
import { Menu, Phone, X } from 'lucide-react';
import { formatPhoneLink } from '../lib/media.ts';

interface HeaderProps {
  currentPath: string;
  phone: string;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
  { label: 'Delivery', path: '/delivery' },
  { label: 'Villages', path: '/villages' },
  { label: 'Book', path: '/book' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Contact', path: '/contact' },
];

export function Header({ currentPath, phone, onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0026AE] text-[#FDFDFD] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FD5301]"
        >
          INDANE NALA
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-white/90">
          {NAV_ITEMS.map((item) => {
            const active =
              currentPath === item.path ||
              (item.path === '/villages' && currentPath.startsWith('/villages/'));
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLink(e, item.path)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                  active
                    ? 'text-white border-[#FD5301]'
                    : 'border-transparent hover:text-white hover:border-white/50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={formatPhoneLink(phone)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#FD5301] hover:bg-[#E04800] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Call {phone}</span>
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden p-2 text-white hover:bg-white/10 rounded-lg transition-colors shrink-0"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {menuOpen && (
        <div className="md:hidden bg-[#001B80] border-t border-white/10 px-4 py-4">
          <nav className="flex flex-col gap-1">
            {[
              { label: 'Home', path: '/' },
              ...NAV_ITEMS,
              { label: 'Reviews', path: '/reviews' },
              { label: 'About Us', path: '/about' },
              { label: 'Admin Portal', path: '/admin' },
            ].map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLink(e, item.path)}
                className={`px-3 py-3 rounded-lg text-base font-medium transition-colors ${
                  currentPath === item.path
                    ? 'bg-white/15 text-white'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
