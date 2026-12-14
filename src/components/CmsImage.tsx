import { useState } from "react";
import { imageProps } from "@/lib/images";
import type { Image } from "@/types/api";

interface CmsImageProps {
  image: Image;
  /** How wide the image appears, e.g. "(min-width: 768px) 50vw, 100vw". */
  sizes: string;
  className?: string;
  /** Set for the main image of a page, which should load first. */
  priority?: boolean;
}

export default function CmsImage({ image, sizes, className, priority = false }: CmsImageProps) {
  // Remembers which address failed, so a new image in the same place still shows.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <img
      {...imageProps(image, sizes)}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={() => setFailedSrc(image.src)}
      data-failed={failedSrc === image.src || undefined}
      className={className}
    />
  );
}
