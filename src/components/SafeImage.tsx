import React, { useState } from 'react';
import { Flame } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  ...props
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0026AE] to-[#001B80] text-white/90 p-6 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'Agency visual'}
      >
        <Flame className="w-10 h-10 text-[#FD5301] mb-2" aria-hidden="true" />
        <span className="text-sm font-semibold tracking-tight max-w-xs">
          {fallbackTitle || alt || 'INDANE LPG GAS AGENCY, NALA'}
        </span>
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
      {...props}
    />
  );
}
