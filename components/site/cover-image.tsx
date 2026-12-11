"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Split `object-*` image positioning classes from container sizing/rounding classes. */
function splitClasses(className?: string) {
  if (!className) return { boxClass: "", objectClass: "object-cover" };
  const box: string[] = [];
  const obj: string[] = [];
  for (const token of className.trim().split(/\s+/)) {
    if (/^(?:[a-z0-9-]+:)*object-/.test(token)) obj.push(token);
    else box.push(token);
  }
  return {
    boxClass: box.join(" "),
    objectClass: obj.length ? obj.join(" ") : "object-cover",
  };
}

/** Subtle lotus watermark inside the shimmering placeholder so it fits Mind & Soul Works. */
function LotusWatermark() {
  return (
    <svg viewBox="0 0 142 87" className="h-7 w-11 text-sage-400/35" fill="currentColor" aria-hidden>
      <path d="M141.89,26.92c-12.4.05-24.52,2-35.31,8.2-1.47.84-11.22,8.37-11.69,7.8.11-17.37-11.37-31.98-23.64-42.92-.09.07-.19.14-.28.21-.09-.07-.19-.14-.28-.21-12.27,10.94-23.75,25.55-23.64,42.92-.47.57-10.22-6.96-11.69-7.8C24.57,28.92,12.45,26.97.05,26.92c-.91,24.06,10.49,46.98,33.75,55.77,2,.75,9.25,3.24,10.76,3.24,3.51.32,7.38.49,11.56.41,2.62-.05,5.1-.2,7.44-.41.75-.08,1.73-.33,2.88-.65,1.34-.38,2.64-.88,2.61-1.34-30.09,3.31-56.9-11.86-62.74-42.77-.52-2.75.24-5.64-1.25-8.24,12.04-.6,25.99,3.48,35.47,11.02,7.76,6.17,5.73,8.92,8.77,17.24,1.84,5.05,5.81,11.57,9.73,15.26,1.66,1.55,9.85,7.36,11.6,7.51.11.01.22.01.34,0,.12.01.23.01.34,0,1.75-.15,9.94-5.96,11.6-7.51,3.92-3.69,7.89-10.21,9.73-15.26,3.04-8.32,1.01-11.07,8.77-17.24,9.48-7.54,23.43-11.62,35.47-11.02-1.49,2.6-.73,5.49-1.25,8.24-5.84,30.91-32.65,46.08-62.74,42.77-.03.46,1.27.96,2.61,1.34,1.15.32,2.13.57,2.88.65,2.34.21,4.82.36,7.44.41,4.18.08,8.05-.09,11.56-.41,1.51,0,8.76-2.49,10.76-3.24,23.26-8.79,34.66-31.71,33.75-55.77ZM71.25,82.85c-.09-.07-.19-.13-.28-.21-.09.08-.19.14-.28.21-26.32-18.79-23.95-55.35.28-74.49,24.23,19.14,26.6,55.7.28,74.49Z" />
    </svg>
  );
}

/**
 * A cover or hero photo, sized for the visitor's screen.
 * - The website's own images ("/session-covers/…jpg") go through Next.js image optimization:
 *   each device gets a WebP at the width it needs instead of the full original.
 * - Photos uploaded in the admin ("/api/cover/…") are already resized to a small WebP when they're
 *   uploaded, so they're shown as they are.
 * - Card and banner photos show a warm Facebook-style shimmer placeholder until the image finishes loading,
 *   then fade in smoothly.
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
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const loaded = loadedSrc === src;
  const failed = failedSrc === src;

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  const onLoad = () => setLoadedSrc(src);
  const onError = () => setFailedSrc(src);

  // Full-bleed hero background: keep flat stacking so `-z-10` inside `relative isolate` works as expected.
  if (fill) {
    const fadeClass = priority ? "" : cn("transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0");
    if (ownImage) {
      return (
        <Image
          ref={imgRef}
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={onLoad}
          onError={onError}
          className={cn(className, fadeClass)}
        />
      );
    }
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={cn("absolute inset-0 h-full w-full", className, fadeClass)}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        onLoad={onLoad}
        onError={onError}
      />
    );
  }

  const { boxClass, objectClass } = splitClasses(className);
  const imageClass = cn(
    "relative z-10 h-full w-full transition-opacity duration-500",
    objectClass,
    loaded ? "opacity-100" : "opacity-0",
  );

  return (
    <div className={cn("relative overflow-hidden bg-stone-100", boxClass)}>
      {!failed && (
        <div
          aria-hidden
          className={cn(
            "msw-shimmer pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300",
            loaded ? "opacity-0" : "opacity-100",
          )}
        >
          <LotusWatermark />
        </div>
      )}
      {ownImage ? (
        // width/height only set the shape for the browser; the wrapper and CSS classes decide the shown size.
        <Image
          ref={imgRef}
          src={src}
          alt={alt}
          width={1200}
          height={800}
          sizes={sizes}
          priority={priority}
          onLoad={onLoad}
          onError={onError}
          className={imageClass}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          className={imageClass}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          onLoad={onLoad}
          onError={onError}
        />
      )}
    </div>
  );
}

/** `sizes` for cards in a 1 / 2 / 3 column grid. */
export const CARD_SIZES = "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw";
