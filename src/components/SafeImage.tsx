import { useState } from 'react';
import { Bike } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  fallbackLabel?: string;
  darkFallback?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  fallbackLabel,
  darkFallback = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2.5 p-6 text-center ${
          darkFallback
            ? 'bg-gradient-to-br from-[#1B1D21] to-[#111214] text-neutral-400'
            : 'bg-gradient-to-br from-[#EFEFEA] to-[#E3E3DC] text-[#52555C]'
        } ${className}`}
      >
        <Bike className="w-10 h-10 opacity-55" strokeWidth={1.5} aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide max-w-[18ch] truncate">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
