import { useEffect, useState } from 'react'
import { loadNews } from '@/lib/news'
import type { NewsFeed } from '@/lib/news'

/** Feed de notícias do Metrô CPTM; `null` enquanto carrega. */
export function useNews(): NewsFeed | null {
  const [feed, setFeed] = useState<NewsFeed | null>(null)
  useEffect(() => {
    let active = true
    loadNews().then((loaded) => { if (active) setFeed(loaded) })
    return () => { active = false }
  }, [])
  return feed
}
