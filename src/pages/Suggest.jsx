import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function Suggest() {
  const [form, setForm] = useState({
    question_text: '',
    option_a_label: '',
    option_b_label: '',
    submitter_name: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [suggestions, setSuggestions] = useState([])

  useEffect(() => {
    loadSuggestions()
  }, [])

  async function loadSuggestions() {
    const { data } = await supabase
      .from('suggestions')
      .select('*')
      .eq('is_promoted', false)
      .order('upvote_count', { ascending: false })
      .order('created_at', { ascending: false })
    if (data) setSuggestions(data)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.question_text.trim() || !form.option_a_label.trim() || !form.option_b_label.trim()) return
    setSubmitting(true)

    const { error } = await supabase.from('suggestions').insert({
      question_text: form.question_text.trim(),
      option_a_label: form.option_a_label.trim(),
      option_b_label: form.option_b_label.trim(),
      submitter_name: form.submitter_name.trim() || null,
    })

    if (!error) {
      setSubmitted(true)
      setForm({ question_text: '', option_a_label: '', option_b_label: '', submitter_name: '' })
      await loadSuggestions()
    }
    setSubmitting(false)
  }

  async function handleUpvote(id) {
    const key = `upvote_${id}`
    if (localStorage.getItem(key)) return

    const { error } = await supabase.rpc('increment_upvote', { p_suggestion_id: id })
    if (!error) {
      localStorage.setItem(key, '1')
      setSuggestions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, upvote_count: s.upvote_count + 1 } : s))
      )
    }
  }

  const inputClass =
    'w-full border border-stone-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-garnet bg-white'

  return (
    <main className="max-w-2xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold text-stone-900 mb-8">Suggest a Question</h1>

      {submitted && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800 text-sm">
          Submitted. Thanks! It'll show up in the queue below.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 mb-14">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Question</label>
          <input
            type="text"
            value={form.question_text}
            onChange={(e) => setForm((f) => ({ ...f, question_text: e.target.value }))}
            placeholder="Is a hot dog a sandwich?"
            className={inputClass}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Option A</label>
            <input
              type="text"
              value={form.option_a_label}
              onChange={(e) => setForm((f) => ({ ...f, option_a_label: e.target.value }))}
              placeholder="Yes, it is"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Option B</label>
            <input
              type="text"
              value={form.option_b_label}
              onChange={(e) => setForm((f) => ({ ...f, option_b_label: e.target.value }))}
              placeholder="Absolutely not"
              className={inputClass}
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1.5">
            Your name <span className="text-stone-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={form.submitter_name}
            onChange={(e) => setForm((f) => ({ ...f, submitter_name: e.target.value }))}
            placeholder="Leave blank to stay anonymous"
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="bg-garnet text-white px-6 py-3 rounded-xl text-sm font-semibold hover:bg-garnet-dark disabled:opacity-50 transition-colors"
        >
          {submitting ? 'Submitting...' : 'Submit suggestion'}
        </button>
      </form>

      <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-500 mb-4">
        Current suggestions
      </h2>

      {suggestions.length === 0 ? (
        <p className="text-stone-400 text-sm">No suggestions yet. Be the first.</p>
      ) : (
        <div className="space-y-3">
          {suggestions.map((s) => {
            const alreadyVoted = !!localStorage.getItem(`upvote_${s.id}`)
            return (
              <div
                key={s.id}
                className="flex items-start gap-4 p-4 border border-stone-200 rounded-xl bg-white"
              >
                <button
                  onClick={() => handleUpvote(s.id)}
                  disabled={alreadyVoted}
                  className={`flex flex-col items-center text-xs gap-0.5 min-w-[36px] pt-0.5 transition-colors ${
                    alreadyVoted ? 'text-garnet cursor-default' : 'text-stone-400 hover:text-garnet'
                  }`}
                >
                  <span className="text-base leading-none">▲</span>
                  <span className="font-bold tabular-nums">{s.upvote_count}</span>
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-800 leading-snug">{s.question_text}</p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {s.option_a_label} vs. {s.option_b_label}
                  </p>
                  {s.submitter_name && (
                    <p className="text-xs text-stone-400 mt-0.5">by {s.submitter_name}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}
