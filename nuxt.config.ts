import tailwindcss from '@tailwindcss/vite'

const publicCsp = [
  "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'self'",
  "img-src 'self' data: https:", "media-src 'self' https:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com",
  "script-src 'self' 'unsafe-inline'",
  process.env.NODE_ENV === 'production' ? "connect-src 'self'" : "connect-src 'self' ws: wss:"
].join('; ')

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@vueuse/nuxt'],
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },
  typescript: { strict: true },
  components: [
    {
      path: '~/components',
      // pathPrefix: false,
    },
  ],
  nitro: {
    preset: 'node-server',
  },
  runtimeConfig: {
    // Storage: 'local' (default, dev) atau 's3' (S3-compatible: AWS S3, R2, MinIO, ...). Override lewat env NUXT_*.
    // 'true' bila aplikasi berada di belakang reverse proxy tepercaya (Nginx, Cloudflare): IP klien dibaca dari X-Forwarded-For.
    // Jangan aktifkan jika server bisa diakses langsung — header itu bisa dipalsukan dan melemahkan rate limit.
    trustProxy: '',
    storageDriver: 'local',
    storageLocalDir: '.data/uploads',
    s3Endpoint: '',
    s3Region: 'auto',
    s3Bucket: '',
    s3AccessKeyId: '',
    s3SecretAccessKey: '',
    s3PublicUrl: '',
    s3ForcePathStyle: 'false',
    public: {
      appName: 'Helora Invite',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000'
    }
  },

  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      titleTemplate: (title?: string) => (title ? `${title} · Helora Invite` : 'Helora Invite'),
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#0d1b2a' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'
        }
      ]
    }
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
      }
    },
    // Dashboard tidak boleh di-embed di iframe (clickjacking). Undangan publik (/i/**) sengaja tidak dibatasi.
    '/login': { headers: { 'X-Frame-Options': 'DENY' } },
    '/dashboard/**': { headers: { 'X-Frame-Options': 'DENY' }, ssr: false },
    '/preview/**': { headers: { 'X-Frame-Options': 'DENY' }, ssr: false },
    // Undangan publik: CSP membatasi sumber muat (gambar/audio https dari storage/CDN, font Google). 'unsafe-inline' script
    // diperlukan oleh payload hidrasi Nuxt; eksekusi dari domain lain tetap diblokir.
    '/i/**': { headers: { 'Content-Security-Policy': publicCsp, 'X-Robots-Tag': 'index, follow' } }
  }
})
