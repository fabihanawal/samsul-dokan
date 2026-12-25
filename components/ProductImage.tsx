import React, { useEffect, useState } from 'react';
import {
  Apple,
  Coffee,
  Cookie,
  Droplets,
  Leaf,
  Package,
  Sparkles,
  Wheat
} from 'lucide-react';
import { Category } from '../types';
import { useResolvedImage } from './SmartImage';

interface ProductImageProps {
  src: string;
  alt: string;
  category: Category;
  className?: string;
}

const STUDIO_STYLES: Record<
  string,
  { bg: string; fg: string; accent: string; Icon: React.FC<{ size?: number; strokeWidth?: number; className?: string }> }
> = {
  [Category.RICE]: { bg: 'bg-[#F3EFE8]', fg: 'text-[#6B5B45]', accent: 'border-[#E5DDD0]', Icon: Wheat },
  [Category.OIL]: { bg: 'bg-[#F6F1E4]', fg: 'text-[#8C6416]', accent: 'border-[#E8DEC3]', Icon: Droplets },
  [Category.VEGETABLES]: { bg: 'bg-[#EDF3ED]', fg: 'text-[#255C3B]', accent: 'border-[#D4E2D5]', Icon: Leaf },
  [Category.FRUITS]: { bg: 'bg-[#F7ECEA]', fg: 'text-[#963A2E]', accent: 'border-[#E9D4D0]', Icon: Apple },
  [Category.SNACKS]: { bg: 'bg-[#F6EFE6]', fg: 'text-[#7F4D26]', accent: 'border-[#E6D6C4]', Icon: Cookie },
  [Category.BEVERAGES]: { bg: 'bg-[#EAF1F4]', fg: 'text-[#245368]', accent: 'border-[#D0DFE6]', Icon: Coffee },
  [Category.HOUSEHOLD]: { bg: 'bg-[#EEF1F3]', fg: 'text-[#394A54]', accent: 'border-[#D8E0E4]', Icon: Sparkles }
};

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  category,
  className = 'w-full h-full object-cover'
}) => {
  const [failed, setFailed] = useState(false);
  const isStudioKey = !src || src.startsWith('studio:');
  const { resolvedSrc, loading } = useResolvedImage(isStudioKey ? null : src);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const style = STUDIO_STYLES[category] || {
    bg: 'bg-[#F1F3EF]',
    fg: 'text-[#4B5751]',
    accent: 'border-[#E2E6E1]',
    Icon: Package
  };
  const { Icon } = style;

  if (loading) {
    return <div className={`w-full h-full ${style.bg} animate-pulse`} role="img" aria-label={alt} />;
  }

  if (isStudioKey || failed || !resolvedSrc) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center p-4 ${style.bg} ${style.fg} select-none`}
        role="img"
        aria-label={alt}
      >
        <div
          className={`w-16 h-16 rounded-2xl border ${style.accent} bg-white/75 flex items-center justify-center mb-3`}
        >
          <Icon size={28} strokeWidth={1.6} />
        </div>
        <span className="text-[11px] font-medium tracking-wide opacity-80 text-center line-clamp-1">
          {category}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};
