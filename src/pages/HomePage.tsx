import React, { useMemo, useState } from 'react';
import { Search, ArrowRight, PackageCheck, Sun, Moon } from 'lucide-react';
import { AppPage, CategoryRecord, StickerRecord } from '../types/sticker';
import { StickerCard } from '../components/StickerCard';
import { StickerPreviewImage } from '../components/StickerPreviewImage';
import { exportStickerPackZip } from '../utils/stickerMedia';

interface HomePageProps {
  stickers: StickerRecord[];
  categories: CategoryRecord[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectSticker: (sticker: StickerRecord) => void;
  onSelectCategory: (categoryId: string) => void;
  onNavigate: (page: AppPage) => void;
  onDownloaded: (sticker: StickerRecord) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  stickers,
  categories,
  loading,
  searchQuery,
  onSearchChange,
  onSelectSticker,
  onSelectCategory,
  onNavigate,
  onDownloaded,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [darkPreview, setDarkPreview] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const filteredStickers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stickers.filter((s) => {
      const matchesCat =
        selectedCategory === 'all'
          ? true
          : selectedCategory === 'trending'
          ? s.isTrending
          : s.categoryId === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.categoryName.toLowerCase().includes(q) ||
        (s.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [stickers, searchQuery, selectedCategory]);

  const showcaseStickers = stickers.slice(0, 4);
  const totalDownloads = useMemo(
    () => stickers.reduce((sum, s) => sum + (s.downloadCount || 0), 0),
    [stickers]
  );

  const handleExportPack = async () => {
    if (exporting || filteredStickers.length === 0) return;
    setExporting(true);
    setExportError(null);
    try {
      const label =
        selectedCategory === 'all'
          ? 'WhatsApp Stickers Hub Featured'
          : categories.find((c) => c.id === selectedCategory)?.name || 'Sticker Pack';
      await exportStickerPackZip(filteredStickers, label);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Could not export sticker pack.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-16">
      {/* Section 1: Storefront Hero */}
      <section className="bg-white border-b border-[#E3E9E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="font-display font-bold text-[#111B21] tracking-tight leading-[1.08] text-balance" style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.6rem)' }}>
              Express more with crisp WhatsApp stickers
            </h1>
            <p className="text-base text-[#54656F] max-w-xl leading-relaxed">
              Browse Love, Funny, Tamil, Morning, Birthday, and Festival sticker collections.
              Download real 512×512 transparent WebP or PNG files, or export a ready-to-import pack ZIP.
            </p>

            {/* Primary search bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) onNavigate('all');
              }}
              className="flex flex-col sm:flex-row gap-3 max-w-xl"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search stickers by name, mood, or Tamil..."
                  aria-label="Search stickers"
                  className="w-full h-11 pl-10 pr-4 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm text-[#111B21] placeholder:text-[#667781] focus:outline-none focus:border-[#008069] focus:bg-white transition-colors"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-5 bg-[#008069] hover:bg-[#016B58] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                Explore All
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quiet inline metrics */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#54656F] pt-1">
              <span className="tabular-nums font-medium text-[#111B21]">{stickers.length} ready stickers</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-[#111B21]">{categories.length} categories</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-[#111B21]">{totalDownloads.toLocaleString()} downloads</span>
              <span aria-hidden="true">·</span>
              <span>512×512 WebP &amp; PNG</span>
            </div>
          </div>

          {/* Right visual showcase */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {showcaseStickers.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSticker(item)}
                className="group aspect-square rounded-2xl sticker-checkerboard border border-[#E3E9E5] p-4 transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008069]"
                aria-label={`Preview ${item.name}`}
              >
                <StickerPreviewImage src={item.imageUrl} alt={item.name} className="group-hover:scale-105" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Filterable Sticker Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#111B21]">
              Browse sticker collection
            </h2>
            <p className="text-sm text-[#54656F] mt-1">
              Click any sticker to inspect transparency, download WebP/PNG, or share on WhatsApp.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDarkPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCE4E0] bg-white text-xs font-medium text-[#111B21] hover:bg-[#F0F4F2] transition-colors whitespace-nowrap shrink-0"
              aria-label="Toggle dark chat preview background"
            >
              {darkPreview ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkPreview ? 'Light Grid' : 'Dark Chat'}
            </button>

            <button
              type="button"
              onClick={handleExportPack}
              disabled={exporting || filteredStickers.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#008069] text-xs font-semibold text-[#008069] bg-white hover:bg-[#E7F6F0] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              {exporting ? 'Packing ZIP...' : 'Download Pack ZIP'}
            </button>
          </div>
        </div>

        {exportError && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
            {exportError}
          </p>
        )}

        {/* Interactive Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2" role="tablist" aria-label="Sticker categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#008069] text-white'
                : 'bg-white border border-[#E3E9E5] text-[#54656F] hover:text-[#111B21]'
            }`}
          >
            All Stickers
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#008069] text-white'
                  : 'bg-white border border-[#E3E9E5] text-[#54656F] hover:text-[#111B21]'
              }`}
            >
              {cat.emoji ? `${cat.emoji} ` : ''}
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-[#E3E9E5] rounded-2xl p-4 animate-pulse">
                <div className="aspect-square w-full bg-[#EDF2EF] rounded-xl mb-4" />
                <div className="h-3 w-24 bg-[#EDF2EF] rounded mb-2" />
                <div className="h-4 w-40 bg-[#EDF2EF] rounded mb-4" />
                <div className="h-9 w-full bg-[#EDF2EF] rounded-lg" />
              </div>
            ))}
          </div>
        ) : filteredStickers.length === 0 ? (
          <div className="bg-white border border-[#E3E9E5] rounded-2xl p-12 text-center">
            <h3 className="font-display font-semibold text-lg text-[#111B21] mb-1">
              No stickers found
            </h3>
            <p className="text-sm text-[#54656F] mb-5">
              Try a different search keyword or switch back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                onSearchChange('');
              }}
              className="px-4 py-2 bg-[#008069] text-white text-sm font-medium rounded-lg hover:bg-[#016B58] transition-colors"
            >
              Show All Stickers
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStickers.slice(0, 9).map((sticker) => (
              <StickerCard
                key={sticker.id}
                sticker={sticker}
                onSelect={onSelectSticker}
                onDownloaded={onDownloaded}
                darkPreview={darkPreview}
              />
            ))}
          </div>
        )}

        {filteredStickers.length > 9 && (
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => {
                if (selectedCategory !== 'all') {
                  onSelectCategory(selectedCategory);
                } else {
                  onNavigate('all');
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#DCE4E0] hover:border-[#008069] text-sm font-semibold text-[#111B21] rounded-xl transition-colors"
            >
              View all {filteredStickers.length} stickers
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* Section 3: How to Import into WhatsApp */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0B3B31] text-white rounded-3xl p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
              Real files ready for WhatsApp Web &amp; Sticker Maker
            </h2>
            <p className="text-sm sm:text-base text-[#C6E4DC] leading-relaxed max-w-2xl">
              Every download delivers an actual 512×512 transparent WebP or PNG sticker file.
              Upload directly in WhatsApp Web, or bundle up to 30 stickers into a ZIP pack containing a standard <code className="font-mono text-xs bg-white/10 px-1.5 py-0.5 rounded">contents.json</code> manifest and 96×96 tray icon.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="px-5 py-3 bg-[#25D366] hover:bg-[#1FB858] text-[#111B21] text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Read Import Guide
            </button>
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Browse Categories
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
