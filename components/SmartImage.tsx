import React, { useEffect, useState } from 'react';
import { getCachedMediaSrc, isMediaReference, resolveMediaSrc } from '../firebase';

export function useResolvedImage(src?: string | null): {
  resolvedSrc: string | null;
  loading: boolean;
} {
  const isMedia = isMediaReference(src);
  const initialCached = src ? getCachedMediaSrc(src) : null;
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(
    isMedia ? initialCached : src || null
  );
  const [loading, setLoading] = useState<boolean>(Boolean(isMedia && !initialCached));

  useEffect(() => {
    let active = true;
    if (!src) {
      setResolvedSrc(null);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if (!isMediaReference(src)) {
      setResolvedSrc(src);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const cached = getCachedMediaSrc(src);
    if (cached) {
      setResolvedSrc(cached);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    resolveMediaSrc(src).then((url) => {
      if (!active) return;
      setResolvedSrc(url);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [src]);

  return { resolvedSrc, loading };
}

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  onError?: () => void;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
  onError
}) => {
  const { resolvedSrc, loading: resolving } = useResolvedImage(src);

  if (resolving || !resolvedSrc) {
    return (
      <div
        className={`${className} bg-[#F1F3EF] animate-pulse`}
        role="img"
        aria-label={alt}
      />
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={onError}
      className={className}
      loading={loading}
    />
  );
};
