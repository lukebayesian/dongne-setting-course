import type { MetadataRoute } from "next";
import { getRegions } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const courses = getRegions().flatMap(({ region, courses }) =>
    courses.map((c) => ({ url: `${SITE_URL}/${region.slug}/${c.slug}`, lastModified: region.collectedAt })),
  );
  return [{ url: SITE_URL }, ...courses];
}
