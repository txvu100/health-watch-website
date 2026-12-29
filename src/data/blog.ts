import { route } from './routes'
import type { Lang } from './translations'
import initialPost from './first-visit.json'

type Bilingual = Record<Lang, string>
export type BlogPost = typeof initialPost & {
  category: Bilingual & { id: string }
  cover?: string
  video?: string
  pdf?: string
  published?: string
}
type Feed = {
  posts: BlogPost[]
  notices: (Bilingual & { start: string; end: string })[]
}

// Vite injects a single public snapshot per build. Local drafts and accounts
// never pass through Astro. Ignore the demo snapshot in production builds.
declare const __CMS_FEED__: Feed | null
const local = import.meta.env.DEV
  ? import.meta.glob<Feed>('./cms-local.json', { eager: true, import: 'default' })['./cms-local.json']
  : undefined
const fallback = {
  ...initialPost,
  category: { id: 'resources', en: 'Patient Resources', es: 'Recursos para pacientes' },
}
export const { posts, notices }: Feed = __CMS_FEED__ ?? local ?? { posts: [fallback], notices: [] }

export function postHref(post: BlogPost, lang: Lang) {
  return `${route('blog', lang)}${post[lang].slug}/`
}

export function blogPaths(lang: Lang) {
  return [
    { params: { slug: undefined }, props: {} },
    ...posts.map((post) => ({ params: { slug: post[lang].slug }, props: { post } })),
  ]
}
