import Image from "next/image";

/**
 * A cover or hero photo, sized for the visitor's screen.
 * - The website's own images ("/session-covers/…jpg") go through Next.js image optimization:
 *   each device gets a WebP at the width it needs instead of the full original.
 * - Photos uploaded in the admin ("/api/cover/…") are already resized to a small WebP when they're
 *   uploaded, so they're shown as they are.
 * `priority`: the main photo at the top of a page. It loads first instead of waiting (faster first view).
 * Everything else loads only when the visitor scrolls near it.
 * `fill`: covers its parent (which must be `relative` and sized), e.g. a hero background.
 */
export function CoverImage({
  src,
  alt = "",
  className,
  sizes = "100vw",
  priority = false,
  fill = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
}) {
  const ownImage = src.startsWith("/") && !src.startsWith("/api/") && !src.includes("?");
  if (ownImage) {
    return fill ? (
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />
    ) : (
      // width/height only set the shape for the browser; the CSS classes decide the shown size.
      <Image src={src} alt={alt} width={1200} height={800} sizes={sizes} priority={priority} className={className} />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={fill ? `absolute inset-0 h-full w-full ${className ?? ""}` : className}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}

/** `sizes` for cards in a 1 / 2 / 3 column grid. */
export const CARD_SIZES = "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw";
