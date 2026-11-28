/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // The project lives on an exFAT volume, where macOS writes `._` AppleDouble
    // sidecars next to every file. The optimizer's disk cache reads those
    // sidecars back as if they were the cached image, so it serves 4 KB of
    // metadata instead of the picture. The handful of symbol images are
    // pre-sized in /public, so serve them as-is.
    unoptimized: true,
  },
  // The Vercel alias serves the same page as the domain: one address for a reader and for a search engine.
  // (previews have other hosts and are left alone)
  redirects: async () => [{
    source: '/:path*',
    has: [{ type: 'host', value: 'tamil-eelam.vercel.app' }],
    destination: 'https://www.tamileelam.fr/:path*',
    permanent: true,
  }],
  // every file under /fonts carries its release in its name (fetch-fonts.cjs)
  headers: async () => [{
    source: '/fonts/:file*',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
  }, {
    // pictures and sounds keep their names when they change: a returning reader has them for a day without asking,
    // and for a month more while the browser checks behind their back
    source: '/:dir(symbols|archive|images|audio)/:file*',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }],
  }],
}

const lang = require('./scripts/lang-loader.cjs')

module.exports = (phase) => ({
  ...nextConfig,
  // the page's script carries one language of /data, not three (scripts/lang-loader.cjs, data/lang.ts)
  webpack: (config) => {
    config.module.rules.push({
      test: new RegExp(`[\\\\/]data[\\\\/](${lang.FILES.join('|')})\\.ts$`),
      enforce: 'pre',
      use: [{ loader: require.resolve('./scripts/lang-loader.cjs') }],
    })
    return config
  },
  // Concurrent previews must not overwrite one another's JS chunks/manifests.
  // Next sets PORT to the actual listening port before loading this config.
  distDir: phase === 'phase-development-server'
    ? `.next-dev-${process.env.PORT || '3000'}`
    // a second production build (a check before pushing) must not rewrite the
    // chunks under a `next start` that is already serving `.next`
    : process.env.VIGIL_DIST_DIR || '.next',
})
