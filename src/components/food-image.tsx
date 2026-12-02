import type { ImgHTMLAttributes } from 'react';
import { imageVariants } from '@/data/image-variants';

type Props = ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string };
export function FoodImage({ src, alt, sizes, ...props }: Props) {
  const variants = imageVariants[src] || [];
  const unique = variants.filter((v, i) => variants.findIndex(other => other.width === v.width) === i);
  const srcSet = unique.map((v) => `${v.src} ${v.width}w`).join(', ') || undefined;
  return <img src={src} srcSet={srcSet} sizes={sizes || '(max-width: 640px) 100vw, 50vw'} alt={alt} decoding="async" {...props} />;
}
