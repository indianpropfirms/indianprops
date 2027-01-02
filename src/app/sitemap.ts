import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { queryDb } from "@/lib/db";

const SITE_ORIGIN = "https://indianprops.com";
const FIRM_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

type ActiveFirmRow = {
  slug: string;
  updated_at: string | null;
};

// Only public, published firm profile pages belong in the sitemap.
async function getPublicFirmEntries(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const rows = await queryDb<ActiveFirmRow>(
    `select slug,
            to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as updated_at
     from public.companies
     where company_status = 'Active'
       and slug is not null
       and btrim(slug) <> ''
     order by slug asc`
  );

  const now = Date.now();
  const entries: MetadataRoute.Sitemap = [];

  for (const row of rows) {
    const slug = row.slug.trim().toLowerCase();
    if (!FIRM_SLUG_PATTERN.test(slug) || slug.length > 100) continue;

    const updatedAt = row.updated_at;
    const validDate =
      updatedAt && ISO_UTC_PATTERN.test(updatedAt)
        ? new Date(updatedAt)
        : null;
    const lastModified =
      validDate && !Number.isNaN(validDate.getTime()) && validDate.getTime() <= now
        ? updatedAt
        : undefined;

    entries.push({
      url: `${SITE_ORIGIN}/firms/${slug}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return entries;
}

function getStaticEntries(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_ORIGIN}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_ORIGIN}/firms`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_ORIGIN}/compare`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_ORIGIN}/risk-disclosure`, priority: 0.3 },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Opt out of build-time prerendering so firm URLs are always read from the
  // live database (cached via `use cache` / `cacheLife("hours")`).
  await connection();

  let firmEntries: MetadataRoute.Sitemap = [];
  try {
    firmEntries = await getPublicFirmEntries();
  } catch {
    // Never expose database errors in the public sitemap; keep public pages indexed.
    firmEntries = [];
  }

  const seen = new Set<string>();
  return [...getStaticEntries(), ...firmEntries].filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
