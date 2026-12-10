import type { MetadataRoute } from "next";
import { APP_ROUTES } from "@/lib/routes";
import { getSiteUrl } from "@/lib/siteConfig";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: [APP_ROUTES.home, APP_ROUTES.howItWorks, APP_ROUTES.animatedExplainer],
        disallow: ["/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
