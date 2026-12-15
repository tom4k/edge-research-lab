'use client';

import React, { useCallback, useState } from 'react';

/** An image that marks itself while it loads, so its frame can show that something is coming. */
export function LoadingImage({ src, alt, ...rest }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string }) {
  const [settled, setSettled] = useState<string | null>(null);
  // An image in the page's HTML can finish before React is listening for it.
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete) setSettled(src);
  }, [src]);
  return (
    <img
      {...rest}
      key={src}
      ref={check}
      src={src}
      alt={alt}
      data-loading={settled === src ? undefined : ''}
      onLoad={() => setSettled(src)}
      onError={() => setSettled(src)}
    />
  );
}
