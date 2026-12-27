import { MetadataRoute } from 'next'
import { TOOLS } from '@/config/tools'
import seoPages from '@/config/seoPages.json'
import { getDoorways } from '@/lib/blackhatSeo'
import { SITE_URL } from '@/lib/seo'

const BLOG_SLUGS = seoPages.blogSlugs

const FEATURED_TOOL_IDS = ['merge', 'compress', 'pdf2word', 'word2pdf', 'ocr', 'split', 'signature', 'protect', 'unlock', 'qr-code']

const STATIC_LANDING_ROUTES = [...Object.keys(seoPages.staticPages).map(file => `/${file}`), '/sitemap.html']

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/how-it-works`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  const blogRoutes: MetadataRoute.Sitemap = BLOG_SLUGS.map(slug => ({
    url: `${SITE_URL}/blog/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.75,
  }))

  const toolRoutes: MetadataRoute.Sitemap = TOOLS.map(tool => ({
    url: `${SITE_URL}${tool.href || `/${tool.id}`}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: FEATURED_TOOL_IDS.includes(tool.id) ? 0.95 : 0.8,
  }))

  const staticLandingRoutes: MetadataRoute.Sitemap = STATIC_LANDING_ROUTES.map(route => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: route === '/sitemap.html' ? 0.5 : 0.6,
  }))

  const doorwayRoutes: MetadataRoute.Sitemap = getDoorways().map(doorway => ({
    url: `${SITE_URL}/lp/${doorway.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.65,
  }))

  return [...staticRoutes, ...blogRoutes, ...toolRoutes, ...staticLandingRoutes, ...doorwayRoutes]
}
