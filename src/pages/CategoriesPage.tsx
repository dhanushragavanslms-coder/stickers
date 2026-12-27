import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CategoryRecord, StickerRecord } from '../types/sticker';
import { StickerPreviewImage } from '../components/StickerPreviewImage';

interface CategoriesPageProps {
  categories: CategoryRecord[];
  stickers: StickerRecord[];
  onOpenCategory: (categoryId: string) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({
  categories,
  stickers,
  onOpenCategory,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-[#E3E9E5] pb-6">
        <h1 className="font-display font-bold text-3xl text-[#111B21]">Sticker Categories</h1>
        <p className="text-sm text-[#54656F] mt-1">
          Explore curated collections organized by mood, language, wishes, and celebrations.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => {
          const items =
            cat.id === 'trending'
              ? stickers.filter((s) => s.isTrending)
              : stickers.filter((s) => s.categoryId === cat.id);
          const downloads = items.reduce((sum, s) => sum + (s.downloadCount || 0), 0);
          const preview = items[0];

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onOpenCategory(cat.id)}
              className="group bg-white border border-[#E3E9E5] rounded-2xl p-5 text-left flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#008069]/40 hover:shadow-md hover:shadow-[#008069]/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008069]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-2xl mb-2" aria-hidden="true">
                    {cat.emoji || '✨'}
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#111B21] group-hover:text-[#008069] transition-colors">
                    {cat.name}
                  </h2>
                  <p className="text-sm text-[#54656F] mt-1 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                {preview && (
                  <div className="w-16 h-16 rounded-xl sticker-checkerboard border border-[#EFF3F1] p-1.5 shrink-0">
                    <StickerPreviewImage src={preview.imageUrl} alt={preview.name} />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#EFF3F1] text-xs text-[#54656F]">
                <span className="tabular-nums">
                  {items.length} {items.length === 1 ? 'sticker' : 'stickers'} · {downloads.toLocaleString()} downloads
                </span>
                <span className="inline-flex items-center gap-1 text-[#008069] font-semibold">
                  Browse
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
