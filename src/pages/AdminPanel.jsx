import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function AdminPanel() {
  const [authChecked, setAuthChecked] = useState(false)
  const [activeQuestion, setActiveQuestion] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [newQ, setNewQ] = useState({
    question_text: '',
    option_a_label: '',
    option_b_label: '',
    week_label: '',
  })
  const [posting, setPosting] = useState(false)
  const [message, setMessage] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate('/admin/login')
      } else {
        setAuthChecked(true)
        loadData()
      }
    })
  }, [])

  async function loadData() {
    const [{ data: aq }, { data: sug }] = await Promise.all([
      supabase.from('questions').select('*').eq('is_active', true).maybeSingle(),
      supabase
        .from('suggestions')
        .select('*')
        .eq('is_promoted', false)
        .order('upvote_count', { ascending: false }),
    ])
    setActiveQuestion(aq || null)
    setSuggestions(sug || [])
  }

  function flash(msg) {
    setMessage(msg)
    setTimeout(() => setMessage(null), 4000)
  }

  async function handlePostQuestion(e) {
    e.preventDefault()
    if (activeQuestion) {
      if (!confirm('There is already an active question. Post a new one?')) return
    }
    setPosting(true)

    const { error } = await supabase.from('questions').insert({
      ...newQ,
      is_active: true,
    })

    if (!error) {
      flash('Question posted.')
      setNewQ({ question_text: '', option_a_label: '', option_b_label: '', week_label: '' })
      await loadData()
    } else {
      flash('Error: ' + error.message)
    }
    setPosting(false)
  }

  async function handleCloseQuestion() {
    if (!activeQuestion) return
    if (!confirm('Archive this question? Voting ends immediately.')) return

    const { error } = await supabase
      .from('questions')
      .update({ is_active: false, closed_at: new Date().toISOString() })
      .eq('id', activeQuestion.id)

    if (!error) {
      flash('Question archived.')
      await loadData()
    }
  }

  async function handlePromote(suggestion) {
    if (!confirm(`Make "${suggestion.question_text}" the next active question?`)) return

    if (activeQuestion) {
      await supabase
        .from('questions')
        .update({ is_active: false, closed_at: new Date().toISOString() })
        .eq('id', activeQuestion.id)
    }

    const weekLabel = `Week of ${new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })}`

    const { error } = await supabase.from('questions').insert({
      question_text: suggestion.question_text,
      option_a_label: suggestion.option_a_label,
      option_b_label: suggestion.option_b_label,
      week_label: weekLabel,
      is_active: true,
    })

    if (!error) {
      await supabase.from('suggestions').update({ is_promoted: true }).eq('id', suggestion.id)
      flash('Suggestion promoted to active question.')
      await loadData()
    }
  }

  async function handleDeleteSuggestion(id) {
    if (!confirm('Delete this suggestion?')) return
    const { error } = await supabase.from('suggestions').delete().eq('id', id)
    if (!error) setSuggestions((prev) => prev.filter((s) => s.id !== id))
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/admin/login')
  }

  if (!authChecked) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-20 text-center">
        <p className="text-stone-400 text-sm">Checking session...</p>
      </main>
    )
  }

  const inputClass =
    'w-full border border-stone-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-garnet bg-white'

  return (
    <main className="max-w-2xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Admin Panel</h1>
          <p className="text-xs text-stone-400 mt-0.5">University Advising Center</p>
        </div>
        <button onClick={handleLogout} className="text-sm text-stone-400 hover:text-stone-600">
          Sign out
        </button>
      </div>

      {message && (
        <div className="mb-8 p-3 bg-green-50 border border-green-200 rounded-xl text-green-800 text-sm">
          {message}
        </div>
      )}

      {/* Active Question */}
      <section className="mb-12">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-4">
          Active Question
        </h2>
        {activeQuestion ? (
          <div className="p-5 border border-stone-200 rounded-2xl bg-white">
            <p className="text-xs text-stone-400 mb-0.5">{activeQuestion.week_label}</p>
            <p className="font-semibold text-stone-800 mb-0.5">{activeQuestion.question_text}</p>
            <p className="text-sm text-stone-400 mb-5">
              {activeQuestion.option_a_label} vs. {activeQuestion.option_b_label}
            </p>
            <button
              onClick={handleCloseQuestion}
              className="text-sm px-4 py-2 bg-stone-800 text-white rounded-lg hover:bg-stone-700 transition-colors"
            >
              Close and archive
            </button>
          </div>
        ) : (
          <p className="text-stone-400 text-sm">No active question.</p>
        )}
      </section>

      {/* Post New Question */}
      <section className="mb-12">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-4">
          Post a New Question
        </h2>
        <form onSubmit={handlePostQuestion} className="space-y-3">
          <input
            type="text"
            placeholder="Question text"
            value={newQ.question_text}
            onChange={(e) => setNewQ((f) => ({ ...f, question_text: e.target.value }))}
            className={inputClass}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Option A"
              value={newQ.option_a_label}
              onChange={(e) => setNewQ((f) => ({ ...f, option_a_label: e.target.value }))}
              className={inputClass}
              required
            />
            <input
              type="text"
              placeholder="Option B"
              value={newQ.option_b_label}
              onChange={(e) => setNewQ((f) => ({ ...f, option_b_label: e.target.value }))}
              className={inputClass}
              required
            />
          </div>
          <input
            type="text"
            placeholder={`Week of ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`}
            value={newQ.week_label}
            onChange={(e) => setNewQ((f) => ({ ...f, week_label: e.target.value }))}
            className={inputClass}
            required
          />
          <button
            type="submit"
            disabled={posting}
            className="bg-garnet text-white px-6 py-3 rounded-xl text-sm font-semibold hover:bg-garnet-dark disabled:opacity-50 transition-colors"
          >
            {posting ? 'Posting...' : 'Post question'}
          </button>
        </form>
      </section>

      {/* Suggestion Queue */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-4">
          Suggestion Queue ({suggestions.length})
        </h2>
        {suggestions.length === 0 ? (
          <p className="text-stone-400 text-sm">No suggestions pending.</p>
        ) : (
          <div className="space-y-3">
            {suggestions.map((s) => (
              <div
                key={s.id}
                className="flex items-start gap-3 p-4 border border-stone-200 rounded-2xl bg-white"
              >
                <span className="text-sm font-bold text-garnet min-w-[36px] pt-0.5">
                  ▲{s.upvote_count}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-800">{s.question_text}</p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {s.option_a_label} vs. {s.option_b_label}
                  </p>
                  {s.submitter_name && (
                    <p className="text-xs text-stone-400">by {s.submitter_name}</p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handlePromote(s)}
                    className="text-xs px-3 py-1.5 bg-garnet text-white rounded-lg hover:bg-garnet-dark transition-colors"
                  >
                    Promote
                  </button>
                  <button
                    onClick={() => handleDeleteSuggestion(s.id)}
                    className="text-xs px-3 py-1.5 border border-stone-200 text-stone-500 rounded-lg hover:bg-stone-50 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
