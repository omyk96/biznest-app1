import { useState } from 'react';
import { Store } from 'lucide-react';

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackLabel,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 text-slate-400 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Store className="w-7 h-7 text-slate-400/80 mb-1.5" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-slate-500 px-3 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
