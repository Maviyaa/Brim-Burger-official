import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Static hosts receive the .tsx pages and the email fallback, without POST handlers.
  ...(process.env.NEXT_PUBLIC_BRIM_STATIC === '1'
    ? { output: 'export' as const, pageExtensions: ['tsx'] }
    : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  devIndicators: false,
};

export default nextConfig;
