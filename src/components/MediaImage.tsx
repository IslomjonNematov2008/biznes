import { useState } from 'react';
import { Smartphone } from 'lucide-react';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaImage({ src, alt, className = '', fallbackLabel }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#10243D] to-[#071426] border border-white/10 text-[#9AAEC3] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Smartphone className="w-8 h-8 text-[#35C9FF]/70 mb-2" />
        <span className="text-xs font-medium text-[#E8EEF5] line-clamp-2">
          {fallbackLabel || alt}
        </span>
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
      className={className}
    />
  );
}
