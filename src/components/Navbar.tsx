import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppPage } from '../types/sticker';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  isAdminUnlocked: boolean;
}

const NAV_LINKS: Array<{ page: AppPage; label: string }> = [
  { page: 'home', label: 'Home' },
  { page: 'all', label: 'All Stickers' },
  { page: 'categories', label: 'Categories' },
  { page: 'trending', label: 'Trending' },
  { page: 'guide', label: 'Import Guide' },
];

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate, isAdminUnlocked }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E3E9E5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#008069] rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-[#25D366] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
              <path d="M12 8v4l2.5 2.5" />
            </svg>
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-[#111B21]">
            WhatsApp Stickers Hub
          </span>
        </button>

        {/* Zone 2: Primary navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active =
              currentPage === link.page ||
              (link.page === 'all' && currentPage === 'details');
            return (
              <button
                key={link.page}
                type="button"
                onClick={() => handleNav(link.page)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#008069] ${
                  active ? 'text-[#008069]' : 'text-[#54656F] hover:text-[#111B21]'
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-[#008069] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(isAdminUnlocked ? 'admin-dashboard' : 'admin-login')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#008069] hover:bg-[#016B58] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008069]"
          >
            {isAdminUnlocked ? 'Dashboard' : 'Admin Login'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#111B21] hover:bg-[#F0F4F2] transition-colors"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E3E9E5] bg-white px-4 py-4 space-y-1">
          {NAV_LINKS.map((link) => {
            const active = currentPage === link.page;
            return (
              <button
                key={link.page}
                type="button"
                onClick={() => handleNav(link.page)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-[#E7F6F0] text-[#008069]' : 'text-[#54656F] hover:bg-[#F6F8F7] hover:text-[#111B21]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E3E9E5]">
            <button
              type="button"
              onClick={() => handleNav(isAdminUnlocked ? 'admin-dashboard' : 'admin-login')}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#008069] hover:bg-[#016B58] rounded-lg transition-colors"
            >
              {isAdminUnlocked ? 'Admin Dashboard' : 'Admin Login'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
