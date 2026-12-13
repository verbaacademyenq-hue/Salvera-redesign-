const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];
export default {
  reactStrictMode: true,
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async headers() { return [{ source: "/(.*)", headers }]; },
};
