/** @type {import('next').NextConfig} */
const isStaticExport =
  process.env.CF_PAGES === '1' || process.env.STATIC_EXPORT === '1';

const nextConfig = {
  ...(isStaticExport
    ? {
        output: 'export',
        images: {
          unoptimized: true,
        },
      }
    : {}),
};

export default nextConfig;
