import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

/* The vigil is one page. The date is that of the build: the page a search engine fetches is the one built then. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, lastModified: new Date(), changeFrequency: 'monthly', priority: 1 }]
}
