import Image, { type ImageProps } from "next/image";

/**
 * next/image for uploads served by this site; external URLs pasted in the admin are
 * rendered unoptimised so an unknown host never breaks the page.
 */
export function CoverImage({ src, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  return <Image src={src} unoptimized={!src.startsWith("/")} {...props} />;
}
