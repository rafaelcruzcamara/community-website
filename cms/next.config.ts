import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@missao-servos/contracts"],
  async redirects() {
    const site = new URL(process.env.SITE_PUBLIC_URL?.trim() || "https://servosdoespiritosanto.com");
    return ["socio", "hallel", "hallell", "cessao", "eventos"].map((slug) => ({
      source: "/" + slug + ".html",
      destination: site.origin + "/" + (slug === "hallell" ? "hallel" : slug) + ".html",
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
