import React, { useMemo, useState } from 'react';
import { Search, PackageCheck, Sun, Moon } from 'lucide-react';
import { CategoryRecord, StickerFormat, StickerRecord } from '../types/sticker';
import { StickerCard } from '../components/StickerCard';
import { exportStickerPackZip } from '../utils/stickerMedia';

interface BrowsePageProps {
  title: string;
  subtitle: string;
  stickers: StickerRecord[];
  categories: CategoryRecord[];
  initialCategory?: string;
  trendingOnly?: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectSticker: (sticker: StickerRecord) => void;
  onDownloaded: (sticker: StickerRecord) => void;
}

export const BrowsePage: React.FC<BrowsePageProps> = ({
  title,
  subtitle,
  stickers,
  categories,
  initialCategory = 'all',
  trendingOnly = false,
  searchQuery,
  onSearchChange,
  onSelectSticker,
  onDownloaded,
}) => {
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [formatFilter, setFormatFilter] = useState<'all' | StickerFormat>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'name'>('popular');
  const [darkPreview, setDarkPreview] = useState(false);
  const [exporting, setExporting] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = stickers.filter((s) => {
      if (trendingOnly && !s.isTrending) return false;
      if (categoryFilter !== 'all' && categoryFilter !== 'trending' && s.categoryId !== categoryFilter) {
        return false;
      }
      if (categoryFilter === 'trending' && !s.isTrending) return false;
      if (formatFilter !== 'all' && s.format !== formatFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.categoryName.toLowerCase().includes(q) ||
        (s.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0));
  }, [stickers, trendingOnly, categoryFilter, formatFilter, searchQuery, sortBy]);

  const handleExport = async () => {
    if (filtered.length === 0 || exporting) return;
    setExporting(true);
    try {
      await exportStickerPackZip(filtered, title);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E3E9E5] pb-6">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#111B21]">{title}</h1>
          <p className="text-sm text-[#54656F] mt-1">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCE4E0] bg-white text-xs font-medium text-[#111B21] hover:bg-[#F0F4F2] transition-colors whitespace-nowrap"
          >
            {darkPreview ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkPreview ? 'Light Grid' : 'Dark Chat'}
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#008069] hover:bg-[#016B58] text-white text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <PackageCheck className="w-3.5 h-3.5" />
            {exporting ? 'Exporting...' : `Export ZIP (${Math.min(filtered.length, 30)})`}
          </button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search stickers..."
            className="w-full h-10 pl-10 pr-4 bg-white border border-[#DCE4E0] rounded-xl text-sm text-[#111B21] placeholder:text-[#667781] focus:outline-none focus:border-[#008069]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!trendingOnly && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-10 px-3 bg-white border border-[#DCE4E0] rounded-xl text-sm text-[#111B21] focus:outline-none focus:border-[#008069]"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as 'all' | StickerFormat)}
            aria-label="Filter by image format"
            className="h-10 px-3 bg-white border border-[#DCE4E0] rounded-xl text-sm text-[#111B21] focus:outline-none focus:border-[#008069]"
          >
            <option value="all">All Formats</option>
            <option value="webp">WebP only</option>
            <option value="png">PNG only</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'name')}
            aria-label="Sort stickers"
            className="h-10 px-3 bg-white border border-[#DCE4E0] rounded-xl text-sm text-[#111B21] focus:outline-none focus:border-[#008069]"
          >
            <option value="popular">Most Downloaded</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      <p className="text-xs text-[#54656F] tabular-nums">
        Showing {filtered.length} {filtered.length === 1 ? 'sticker' : 'stickers'}
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E3E9E5] rounded-2xl p-12 text-center">
          <h2 className="font-display font-semibold text-lg text-[#111B21] mb-1">
            No matching stickers
          </h2>
          <p className="text-sm text-[#54656F] mb-5">
            Adjust your search or filter selections to see available stickers.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              setFormatFilter('all');
              onSearchChange('');
            }}
            className="px-4 py-2 bg-[#008069] text-white text-sm font-medium rounded-lg hover:bg-[#016B58]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((sticker) => (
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
    </div>
  );
};
