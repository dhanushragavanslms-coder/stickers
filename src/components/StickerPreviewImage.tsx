import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface StickerPreviewImageProps {
  src: string;
  alt: string;
  className?: string;
}

export const StickerPreviewImage: React.FC<StickerPreviewImageProps> = ({
  src,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  const isStarterJpg = /\.jpe?g($|\?)/i.test(src);

  if (failed || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#667781] p-4 text-center">
        <ImageIcon className="w-8 h-8 opacity-50" />
        <span className="text-xs font-medium line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-contain select-none transition-transform duration-200 ease-out ${
        isStarterJpg ? 'mix-blend-multiply' : ''
      } ${className}`}
    />
  );
};
