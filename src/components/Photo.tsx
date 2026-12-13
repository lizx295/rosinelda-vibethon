import Image from "next/image";

type Props = {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  /** Ocupa todo el contenedor (que debe tener position: relative). */
  fill?: boolean;
  /** Ancho y alto en px CSS cuando no es `fill`. */
  size?: number;
  /** Cómo se ve la imagen según el ancho de pantalla, para elegir el archivo justo. */
  sizes?: string;
  priority?: boolean;
};

/**
 * Foto optimizada: Next/Vercel la redimensiona al tamaño en pantalla, la convierte a AVIF/WebP
 * y la guarda en caché. Las ilustraciones SVG, data: y blob: se muestran tal cual.
 */
export function Photo({ src, alt = "", className = "", fill, size, sizes, priority }: Props) {
  if (!src) return <span className={`block bg-surface-2 ${fill ? "absolute inset-0" : ""} ${className}`} style={size ? { width: size, height: size } : undefined} />;
  const raw = /\.svg($|\?)/i.test(src) || src.startsWith("data:") || src.startsWith("blob:");
  if (raw) {
    return (
      <img
        src={src}
        alt={alt}
        loading={priority ? undefined : "lazy"}
        decoding="async"
        width={size}
        height={size}
        className={`${fill ? "absolute inset-0 size-full" : ""} ${className}`}
      />
    );
  }
  if (fill) return <Image src={src} alt={alt} fill sizes={sizes ?? "100vw"} priority={priority} className={className} />;
  return <Image src={src} alt={alt} width={size ?? 96} height={size ?? 96} sizes={sizes ?? `${size ?? 96}px`} priority={priority} className={className} />;
}
