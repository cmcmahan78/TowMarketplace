import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL || "https://towtruckmarket.com";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/messages", "/checkout", "/sell"] }], sitemap: `${base}/sitemap.xml` };
}
