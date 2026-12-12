export interface NewsItem {
  title: string
  /** ISO, ex.: "2026-12-12" */
  date: string
  url: string
}

interface NewsLine {
  number: string
  intercity?: boolean
}

export const SOURCE: { name: string; url: string }
export const PER_LINE: number
export const API_BASES: string[]
export function newsCategory(line: NewsLine): { slug: string; id: number } | null
export function categoryUrl(line: NewsLine): string
export function postsPath(line: NewsLine, limit?: number): string | null
export function plainTitle(html: unknown): string
export function toItems(posts: unknown, limit?: number): NewsItem[]
