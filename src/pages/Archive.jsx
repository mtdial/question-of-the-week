import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function Archive() {
  const [questions, setQuestions] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadArchive()
  }, [])

  async function loadArchive() {
    const { data } = await supabase
      .from('questions')
      .select('*')
      .eq('is_active', false)
      .not('closed_at', 'is', null)
      .order('closed_at', { ascending: false })

    if (data) {
      setQuestions(data)
      const countMap = {}
      await Promise.all(
        data.map(async (q) => {
          const { data: c } = await supabase.rpc('get_vote_counts', { p_question_id: q.id })
          if (c && c[0]) countMap[q.id] = c[0]
        })
      )
      setCounts(countMap)
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-20 text-center">
        <p className="text-stone-400 text-sm">Loading...</p>
      </main>
    )
  }

  return (
    <main className="max-w-2xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold text-stone-900 mb-8">Past Questions</h1>

      {questions.length === 0 ? (
        <p className="text-stone-400 text-sm">Nothing archived yet.</p>
      ) : (
        <div className="space-y-10">
          {questions.map((q) => {
            const c = counts[q.id]
            const total = c ? Number(c.total) : 0
            const pctA = total > 0 ? Math.round((Number(c.count_a) / total) * 100) : 0
            const pctB = total > 0 ? Math.round((Number(c.count_b) / total) * 100) : 0
            return (
              <div key={q.id} className="border-b border-stone-200 pb-10">
                <p className="text-xs text-stone-400 uppercase tracking-widest mb-1">{q.week_label}</p>
                <p className="text-lg font-semibold text-stone-800 mb-5">{q.question_text}</p>
                <div className="space-y-3">
                  <ArchiveBar label={q.option_a_label} pct={pctA} count={c ? Number(c.count_a) : 0} />
                  <ArchiveBar label={q.option_b_label} pct={pctB} count={c ? Number(c.count_b) : 0} />
                </div>
                <p className="text-xs text-stone-400 mt-3">{total} total votes</p>
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}

function ArchiveBar({ label, pct, count }) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-sm text-stone-700">{label}</span>
        <span className="text-sm text-stone-500 tabular-nums">
          {pct}% <span className="text-stone-400">({count})</span>
        </span>
      </div>
      <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-garnet rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
