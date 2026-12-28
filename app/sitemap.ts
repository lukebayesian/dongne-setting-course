import type { MetadataRoute } from "next";
import { getPlaces, getRegions } from "@/lib/data";
import { placePath } from "@/lib/share";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const courses = getRegions().flatMap(({ region, courses }) =>
    courses.map((c) => ({ url: `${SITE_URL}/${region.slug}/${c.slug}`, lastModified: region.collectedAt })),
  );
  const places = [...getPlaces().values()].map((p) => ({ url: SITE_URL + placePath(p.slug), lastModified: p.region.collectedAt }));
  return [{ url: SITE_URL }, ...courses, ...places];
}
