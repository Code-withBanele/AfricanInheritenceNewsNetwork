import type { Image } from "@/types/api";

/** Widths the media endpoint will resize to. */
export const IMAGE_WIDTHS = [320, 640, 960, 1280, 1600, 2000];

const isManaged = (src: string) => src.startsWith("/api/v1/media/");

/** Adds responsive sizes to CMS images. External images are used as they are. */
export function imageProps(image: Image, sizes: string) {
  if (!isManaged(image.src)) return { src: image.src, alt: image.alt };
  return {
    src: `${image.src}?w=1280`,
    srcSet: IMAGE_WIDTHS.map((width) => `${image.src}?w=${width} ${width}w`).join(", "),
    sizes,
    alt: image.alt,
  };
}
