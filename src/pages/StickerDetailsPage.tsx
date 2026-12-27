import React, { useState } from 'react';
import { ArrowLeft, Download, Share2, PackageCheck, Sun, Moon, Check } from 'lucide-react';
import { AppPage, StickerFormat, StickerRecord } from '../types/sticker';
import {
  buildWhatsAppShareUrl,
  downloadStickerFile,
  exportStickerPackZip,
  formatBytes,
} from '../utils/stickerMedia';
import { StickerPreviewImage } from '../components/StickerPreviewImage';
import { StickerCard } from '../components/StickerCard';

interface StickerDetailsPageProps {
  sticker: StickerRecord;
  related: StickerRecord[];
  onBack: () => void;
  onSelectSticker: (sticker: StickerRecord) => void;
  onDownloaded: (sticker: StickerRecord) => void;
  onNavigate: (page: AppPage) => void;
}

export const StickerDetailsPage: React.FC<StickerDetailsPageProps> = ({
  sticker,
  related,
  onBack,
  onSelectSticker,
  onDownloaded,
  onNavigate,
}) => {
  const [darkPreview, setDarkPreview] = useState(false);
  const [savingFormat, setSavingFormat] = useState<StickerFormat | null>(null);
  const [savedFormat, setSavedFormat] = useState<StickerFormat | null>(null);
  const [exportingPack, setExportingPack] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDownload = async (format: StickerFormat) => {
    if (savingFormat) return;
    setSavingFormat(format);
    setErrorMsg(null);
    try {
      await downloadStickerFile(sticker, format);
      onDownloaded(sticker);
      setSavedFormat(format);
      window.setTimeout(() => setSavedFormat(null), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setSavingFormat(null);
    }
  };

  const handleExportCategoryPack = async () => {
    if (exportingPack) return;
    setExportingPack(true);
    setErrorMsg(null);
    try {
      await exportStickerPackZip([sticker, ...related], sticker.categoryName);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create sticker pack.');
    } finally {
      setExportingPack(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#54656F] hover:text-[#008069] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to stickers
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Preview gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div
            className={`aspect-square w-full max-w-lg mx-auto rounded-3xl border border-[#E3E9E5] p-10 flex items-center justify-center transition-colors ${
              darkPreview ? 'sticker-checkerboard-dark' : 'sticker-checkerboard'
            }`}
          >
            <StickerPreviewImage src={sticker.imageUrl} alt={sticker.name} />
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setDarkPreview(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                !darkPreview
                  ? 'bg-[#008069] text-white border-[#008069]'
                  : 'bg-white text-[#54656F] border-[#DCE4E0]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light Chat
            </button>
            <button
              type="button"
              onClick={() => setDarkPreview(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                darkPreview
                  ? 'bg-[#008069] text-white border-[#008069]'
                  : 'bg-white text-[#54656F] border-[#DCE4E0]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark Chat
            </button>
          </div>
        </div>

        {/* Details & Download module */}
        <div className="lg:col-span-6 bg-white border border-[#E3E9E5] rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#54656F] mb-2">
              <span>{sticker.categoryName}</span>
              {sticker.isTrending && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#008069] font-semibold">Trending</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono uppercase">{sticker.format}</span>
            </div>
            <h1 className="font-display font-bold text-3xl text-[#111B21]">{sticker.name}</h1>
            <p className="text-sm text-[#54656F] mt-3 leading-relaxed">
              {sticker.description || 'High-contrast transparent WhatsApp sticker ready for chat and sticker packs.'}
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-4 py-4 border-y border-[#EFF3F1] text-sm">
            <div>
              <dt className="text-xs text-[#667781]">Dimensions</dt>
              <dd className="font-mono font-semibold text-[#111B21] tabular-nums mt-0.5">
                {sticker.width}×{sticker.height}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#667781]">File Size</dt>
              <dd className="font-mono font-semibold text-[#111B21] tabular-nums mt-0.5">
                {formatBytes(sticker.fileSizeBytes)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#667781]">Downloads</dt>
              <dd className="font-mono font-semibold text-[#111B21] tabular-nums mt-0.5">
                {sticker.downloadCount.toLocaleString()}
              </dd>
            </div>
          </dl>

          {sticker.tags && sticker.tags.length > 0 && (
            <div className="text-xs text-[#54656F]">
              <span className="font-medium text-[#111B21]">Tags: </span>
              {sticker.tags.join(' · ')}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleDownload('webp')}
              disabled={savingFormat !== null}
              className="w-full h-12 px-5 bg-[#008069] hover:bg-[#016B58] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {savedFormat === 'webp' ? (
                <>
                  <Check className="w-4 h-4" />
                  Downloaded WebP
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {savingFormat === 'webp' ? 'Preparing WebP...' : 'Download Sticker (WebP 512×512)'}
                </>
              )}
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleDownload('png')}
                disabled={savingFormat !== null}
                className="h-11 px-4 border border-[#DCE4E0] hover:border-[#008069] text-[#111B21] text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {savedFormat === 'png' ? 'Downloaded PNG' : 'Download PNG'}
              </button>

              <a
                href={buildWhatsAppShareUrl(sticker)}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-4 bg-[#E7F6F0] hover:bg-[#D4EFE5] text-[#006B57] text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                Share on WhatsApp
              </a>
            </div>

            <button
              type="button"
              onClick={handleExportCategoryPack}
              disabled={exportingPack}
              className="w-full h-10 px-4 border border-dashed border-[#008069]/50 text-[#008069] hover:bg-[#E7F6F0]/60 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <PackageCheck className="w-4 h-4" />
              {exportingPack
                ? 'Creating WhatsApp pack ZIP...'
                : `Export ${sticker.categoryName} Pack ZIP (with contents.json)`}
            </button>
          </div>

          <div className="pt-4 border-t border-[#EFF3F1] text-xs text-[#54656F] space-y-1.5">
            <p className="font-semibold text-[#111B21]">Quick import tip</p>
            <p>
              In WhatsApp Web, open any chat, select the attachment icon, pick <strong>New Sticker</strong>, and upload the downloaded WebP or PNG file.{' '}
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="text-[#008069] font-semibold hover:underline"
              >
                Full Android &amp; iPhone guide
              </button>
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-display font-bold text-2xl text-[#111B21]">More stickers to try</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.slice(0, 4).map((item) => (
              <StickerCard
                key={item.id}
                sticker={item}
                onSelect={onSelectSticker}
                onDownloaded={onDownloaded}
                darkPreview={darkPreview}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
