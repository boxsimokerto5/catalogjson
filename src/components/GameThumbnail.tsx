import { Gamepad2 } from 'lucide-react';
import { useState } from 'react';

interface GameThumbnailProps {
  src: string;
  alt: string;
  className?: string;
}

export function GameThumbnail({ src, alt, className = '' }: GameThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;

  if (showFallback) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Gamepad2 className="w-7 h-7 opacity-70" />
        <span className="mt-1.5 text-xs font-medium text-slate-600 px-3 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={`object-cover ${className}`}
    />
  );
}
