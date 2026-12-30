import type { NextConfig } from "next";
import { LEGACY_STORE_PRODUCT_IDS } from "./src/lib/legacy-store-ids";
import { JOB_REDIRECTS } from "./src/lib/jobs/redirects";
import { LEGACY_DIRECTORY_REDIRECTS } from "./src/lib/legacy-directory/redirects";

const nextConfig: NextConfig = {
  experimental: {
    // Backstop only. Profile photos now upload straight to Storage, so server
    // actions carry text. 4 MB stays under Vercel's 4.5 MB function body cap.
    serverActions: {
      bodySizeLimit: '4mb',
    },
    staleTimes: {
      dynamic: 0,
      static: 30,
    },
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  poweredByHeader: false,
  compress: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'vpxuzoqsnshvgtukvsqy.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'gddapefwrmucimpdhjrz.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.shopify.com',
        pathname: '/**',
      },
    ],
    formats: ['image/avif', 'image/webp'],
  },
  transpilePackages: ["lucide-react", "framer-motion"],
  async headers() {
    return [
      {
        source: "/og-image.png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Retired neurochirodirectory.com host: first, so its rules win over the shared ones below.
      ...LEGACY_DIRECTORY_REDIRECTS,
      {
        source: '/directory/city/:path*',
        destination: '/chiropractor/:path*',
        permanent: true,
      },
      { source: '/marketplace/founding', destination: '/marketplace/pricing', permanent: true },
      { source: '/partners/demo/ally/:path*', destination: '/partners/demo/growth/:path*', permanent: true },
      { source: '/partners/demo/founding/:path*', destination: '/partners/demo/growth/:path*', permanent: true },
      { source: '/partners/demo/performance/:path*', destination: '/partners/demo/growth/:path*', permanent: true },
      { source: '/partners/demo/partner/:path*', destination: '/partners/demo/growth/:path*', permanent: true },
      { source: '/partners/demo/exclusive/:path*', destination: '/partners/demo/category-owner/:path*', permanent: true },
      { source: '/partners/demo/category-lock/:path*', destination: '/partners/demo/category-owner/:path*', permanent: true },
      { source: '/student/career-pipeline', destination: '/student/dashboard', permanent: false },
      { source: '/student/mentors', destination: '/student/doctors', permanent: false },
      { source: '/student/roadmap', destination: '/student/dashboard', permanent: false },
      { source: '/student/community', destination: '/student/dashboard', permanent: false },
      { source: '/student/academy', destination: '/student/techniques', permanent: false },
      { source: '/student/ce-tracker', destination: '/student/seminars', permanent: false },
      { source: '/student/chiromatch/:path*', destination: '/student/match', permanent: false },
      { source: '/student/chiromatch', destination: '/student/match', permanent: false },
      {
        source: '/admin/directory',
        has: [{ type: 'query', key: 'search', value: '(?<search>.*)' }],
        destination: '/admin/members?q=:search',
        permanent: false,
      },
      { source: '/admin/directory', destination: '/admin/members', permanent: false },
      { source: '/admin/moderation', destination: '/admin/members?status=pending', permanent: false },
      { source: '/admin/doctors/onboarding', destination: '/admin/members?status=onboarding', permanent: false },
      { source: '/admin/users', destination: '/admin/members', permanent: false },
      { source: '/admin/stats/doctors', destination: '/admin/members', permanent: false },
      { source: '/admin/dashboard', destination: '/admin', permanent: false },
      { source: '/admin/contact-requests', destination: '/admin/leads?tab=requests', permanent: false },
      { source: '/admin/list', destination: '/admin/leads?tab=waitlist', permanent: false },
      { source: '/admin/referrals', destination: '/admin/leads?tab=introductions', permanent: false },
      { source: '/admin/stats/recommendations', destination: '/admin/leads?tab=introductions&view=stats', permanent: false },
      { source: '/admin/match', destination: '/admin/leads?tab=matching', permanent: false },
      { source: '/admin/invisible-doctors', destination: '/admin/coverage?tab=pins', permanent: false },
      { source: '/admin/search', destination: '/admin/people', permanent: false },
      { source: '/admin/approvals/seminars', destination: '/admin/seminars', permanent: false },
      { source: '/admin/agents', destination: '/admin/content', permanent: false },
      { source: '/admin/message-reports', destination: '/admin/content', permanent: false },
      { source: '/admin/coverage/work', destination: '/admin/coverage', permanent: false },
      { source: '/admin/broadcast/messages', destination: '/admin/broadcast', permanent: false },
      { source: '/admin/announcements', destination: '/admin/content?tab=announcements', permanent: false },
      { source: '/admin/logs', destination: '/admin/audit', permanent: false },
      ...JOB_REDIRECTS,
      ...LEGACY_STORE_PRODUCT_IDS.map((id) => ({
        source: `/store/${id}`,
        destination: '/store',
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
