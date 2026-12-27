import React from 'react';
import { AppPage } from '../types/sticker';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-white border-t border-[#E3E9E5] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <h2 className="font-display font-bold text-lg text-[#111B21] mb-2">
              WhatsApp Stickers Hub
            </h2>
            <p className="text-sm text-[#54656F] max-w-md leading-relaxed">
              Curated transparent WebP and PNG stickers ready for personal chats, festival wishes,
              and custom sticker packs. All downloads deliver genuine 512×512 image files.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111B21] mb-3">Explore</h3>
            <ul className="space-y-2 text-sm text-[#54656F]">
              <li>
                <button type="button" onClick={() => onNavigate('all')} className="hover:text-[#008069] transition-colors">
                  All Stickers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('categories')} className="hover:text-[#008069] transition-colors">
                  Categories
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('trending')} className="hover:text-[#008069] transition-colors">
                  Trending Stickers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('guide')} className="hover:text-[#008069] transition-colors">
                  How to Import to WhatsApp
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111B21] mb-3">Info</h3>
            <ul className="space-y-2 text-sm text-[#54656F]">
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#008069] transition-colors">
                  About
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#008069] transition-colors">
                  Contact
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#008069] transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('setup')} className="hover:text-[#008069] transition-colors">
                  Firebase Setup Guide
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('admin-login')} className="hover:text-[#008069] transition-colors">
                  Admin Login
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E3E9E5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#667781]">
          <p>© {new Date().getFullYear()} WhatsApp Stickers Hub. All rights reserved.</p>
          <p>Not affiliated with WhatsApp LLC. Stickers exported in 512×512 WebP/PNG format.</p>
        </div>
      </div>
    </footer>
  );
};
