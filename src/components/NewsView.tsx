import { useState } from 'react'
import { Clock, Newspaper, X } from 'lucide-react'
import { NEWS_ARTICLES } from '../data/footballData'
import type { NewsArticle } from '../types/football'

const CATEGORIES = [
  'الكل',
  'تحليل تكتيكي',
  'الدوري السعودي',
  'الدوريات الأوروبية',
  'انتقالات',
] as const

export function NewsView() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('الكل')
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null)

  const articles = NEWS_ARTICLES.filter((a) =>
    category === 'الكل' ? true : a.category === category
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pitch-600/15 text-pitch-300 ring-1 ring-pitch-400/30">
            <Newspaper className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">أخبار وتحليلات الملاعب</h2>
            <p className="text-xs text-pitch-100/60">آخر التغطيات والتقارير الفنية</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                category === cat
                  ? 'bg-pitch-600 text-[#03241e]'
                  : 'glass-card text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {articles.map((article) => (
          <article
            key={article.id}
            onClick={() => setActiveArticle(article)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setActiveArticle(article)
            }}
            className="glass-card glass-card-hover overflow-hidden rounded-3xl"
          >
            <div
              className="relative h-32 p-5"
              style={{
                background: `linear-gradient(135deg, ${article.accentFrom}, ${article.accentTo})`,
              }}
            >
              <div className="pointer-events-none absolute -left-8 -bottom-10 h-36 w-36 rounded-full border-2 border-white/15" />
              <span className="inline-flex rounded-full bg-black/30 px-3 py-1 text-xs font-extrabold text-white backdrop-blur">
                {article.category}
              </span>
            </div>

            <div className="space-y-3 p-5">
              <h3 className="text-base font-black leading-relaxed text-white sm:text-lg">
                {article.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-300">
                {article.summary}
              </p>
              <div className="flex items-center justify-between border-t border-white/5 pt-3 text-xs text-pitch-200/70">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-pitch-400" />
                  {article.timeAgo} • قراءة {article.readTime}
                </span>
                <span className="font-bold text-pitch-300">اقرأ المقال</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setActiveArticle(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeArticle.title}
            className="glass-card max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative p-6"
              style={{
                background: `linear-gradient(135deg, ${activeArticle.accentFrom}, ${activeArticle.accentTo})`,
              }}
            >
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/35 text-white backdrop-blur hover:bg-black/55"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
              <span className="inline-flex rounded-full bg-black/30 px-3 py-1 text-xs font-extrabold text-white">
                {activeArticle.category}
              </span>
              <h3 className="mt-3 text-xl font-black leading-snug text-white">
                {activeArticle.title}
              </h3>
              <p className="mt-2 text-xs font-semibold text-white/80">
                {activeArticle.timeAgo} • وقت القراءة: {activeArticle.readTime}
              </p>
            </div>

            <div className="space-y-4 p-6 text-sm leading-8 text-slate-200">
              <p className="font-bold text-pitch-200">{activeArticle.summary}</p>
              {activeArticle.body.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
