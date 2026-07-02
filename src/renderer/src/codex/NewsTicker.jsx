import { useEffect, useState } from 'react'
import { subscribeChannel, byNewest } from './channels'

// NewsNet crawl — GM-posted headlines scrolling across every game window.
// Renders nothing until at least one headline exists.
export default function NewsTicker() {
  const [news, setNews] = useState([])
  useEffect(() => subscribeChannel('aries_news', (l) => setNews(byNewest(l).slice(0, 8))), [])
  if (!news.length) return null
  const line = news.map((n) => `${n.priority === 'FLASH' ? '⚠ FLASH: ' : n.priority === 'PRIORITY' ? '► ' : ''}${n.headline}`).join('   +++   ')
  return (
    <div className="news-ticker" title="NewsNet — Colonial Wire Service">
      <span className="news-tag">NEWSNET</span>
      <div className="news-crawl"><span key={news[0]?.id}>{line}   +++   {line}</span></div>
    </div>
  )
}
