import Image, { getImageProps } from "next/image";

const optimized = (src: string) => src.startsWith("/eddfa/") && !src.endsWith(".optimized.webp") ? src.replace(/\.webp$/, ".optimized.webp") : src;

// `eager`: in the page for a reason that cannot wait (a photo's other colour); `data-paint`: the colour it shows (paint.tsx); those pictures are
// always decoded with the page, so a photo never blinks while its paint runs.
export function Photo({ src, alt, className = "", priority = false, eager = false, sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw", "data-paint": paint }: { src: string; alt: string; className?: string; priority?: boolean; eager?: boolean; sizes?: string; "data-paint"?: string }) {
  return <Image src={optimized(src)} alt={alt} fill loading={priority || eager ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} sizes={sizes} className={className} data-paint={paint} decoding={paint ? "sync" : undefined} />;
}

// The first section's photo for two shapes of screen (the user, 26 November 2026). Computers and tablets get the wide
// picture; phones, where the wide one showed only the product, get a tall picture of the same room made for them
// (see ASSET-PROVENANCE.md). The browser loads only the one it shows. The first slide of the loop loads at once; the
// others when their turn comes (components/hero-slides.tsx).
export function HeroPhoto({ wide, tall, className = "", priority = true, paint }: { wide: string; tall: string; className?: string; priority?: boolean; paint?: string }) {
  const common = { alt: "", sizes: "100vw", loading: priority ? "eager" : "lazy", fetchPriority: priority ? "high" : "low" } as const;
  const phone = getImageProps({ ...common, src: optimized(tall), width: 1080, height: 1910 }).props;
  const { srcSet, ...computer } = getImageProps({ ...common, src: optimized(wide), width: 3200, height: 1800 }).props;
  return <picture>
    <source media="(max-width: 640px), (max-width: 921px) and (orientation: portrait)" srcSet={phone.srcSet} sizes="100vw" width={1080} height={1910} />
    <img {...computer} srcSet={srcSet} alt="" className={className} data-paint={paint} decoding={paint ? "sync" : "async"} />
  </picture>;
}
