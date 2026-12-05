import type { NextConfig } from "next";

// Static security headers on every response. The Content-Security-Policy is per request (it
// carries a nonce) and is set in src/proxy.ts.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// The dashboard stays out of search engines. With LANDING_PAGE=true the landing page at "/" may
// be indexed; "/:path+" is every other path. Vercel reads the variable at build time, so changing
// it needs a redeploy (which a change of environment variables needs anyway).
const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
const landingPage = process.env.LANDING_PAGE === "true";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: landingPage ? "/:path+" : "/:path*", headers: noIndex },
    ];
  },
};

export default config;
