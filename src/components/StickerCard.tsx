import React, { useState } from 'react';
import { Download, Share2, Check } from 'lucide-react';
import { StickerRecord } from '../types/sticker';
import { buildWhatsAppShareUrl, downloadStickerFile, formatBytes } from '../utils/stickerMedia';
import { StickerPreviewImage } from './StickerPreviewImage';

interface StickerCardProps {
  sticker: StickerRecord;
  onSelect: (sticker: StickerRecord) => void;
  onDownloaded: (sticker: StickerRecord) => void;
  darkPreview?: boolean;
}

export const StickerCard: React.FC<StickerCardProps> = ({
  sticker,
  onSelect,
  onDownloaded,
  darkPreview = false,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [done, setDone] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadStickerFile(sticker, sticker.format);
      onDownloaded(sticker);
      setDone(true);
      window.setTimeout(() => setDone(false), 1800);
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article
      className="group bg-white border border-[#E3E9E5] rounded-2xl p-4 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#008069]/8"
    >
      <button
        type="button"
        onClick={() => onSelect(sticker)}
        className={`relative aspect-square w-full rounded-xl overflow-hidden p-4 mb-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008069] ${
          darkPreview ? 'sticker-checkerboard-dark' : 'sticker-checkerboard'
        }`}
        aria-label={`View details for ${sticker.name}`}
      >
        <StickerPreviewImage
          src={sticker.imageUrl}
          alt={sticker.name}
          className="group-hover:scale-105"
        />
      </button>

      <div className="flex-1 min-w-0 mb-3">
        <div className="flex items-center gap-1.5 text-xs text-[#54656F] mb-1 truncate">
          <span className="truncate">{sticker.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono uppercase shrink-0">{sticker.format}</span>
          {sticker.isTrending && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#008069] font-medium shrink-0">Trending</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => onSelect(sticker)}
          className="block w-full text-left font-display font-semibold text-base text-[#111B21] hover:text-[#008069] transition-colors truncate"
        >
          {sticker.name}
        </button>
        <p className="text-xs text-[#667781] tabular-nums mt-0.5">
          {sticker.downloadCount.toLocaleString()} downloads · {formatBytes(sticker.fileSizeBytes)}
        </p>
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-[#EFF3F1]">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008069] ${
            done
              ? 'bg-[#25D366] text-[#111B21]'
              : 'bg-[#008069] hover:bg-[#016B58] text-white'
          } disabled:opacity-60`}
        >
          {done ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Saved
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Saving...' : `Download ${sticker.format.toUpperCase()}`}
            </>
          )}
        </button>

        <a
          href={buildWhatsAppShareUrl(sticker)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title="Share on WhatsApp"
          aria-label={`Share ${sticker.name} on WhatsApp`}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#DCE4E0] text-[#008069] hover:bg-[#E7F6F0] transition-colors shrink-0"
        >
          <Share2 className="w-4 h-4" />
        </a>
      </div>
    </article>
  );
};
