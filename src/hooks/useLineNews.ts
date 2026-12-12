import { useEffect, useState } from 'react'
import { loadLineNews } from '@/lib/news'
import type { NewsItem } from '@/lib/news'
import type { Line } from '@/types/network'

/** Notícias da linha no Metrô CPTM; lista vazia enquanto carrega ou se não houver. */
export function useLineNews(line: Line): NewsItem[] {
  const [loaded, setLoaded] = useState<{ lineId: string; items: NewsItem[] }>({ lineId: line.id, items: [] })
  useEffect(() => {
    let active = true
    loadLineNews(line).then((items) => { if (active) setLoaded({ lineId: line.id, items }) })
    return () => { active = false }
  }, [line])
  return loaded.lineId === line.id ? loaded.items : []
}
