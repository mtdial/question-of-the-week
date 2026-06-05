import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import ResultBars from '../components/ResultBars'
import ShareCard from '../components/ShareCard'

export default function Home() {
  const [question, setQuestion] = useState(null)
  const [loading, setLoading] = useState(true)
  const [voting, setVoting] = useState(false)
  const [voted, setVoted] = useState(false)
  const [choice, setChoice] = useState(null)
  const [counts, setCounts] = useState(null)
  const [showShare, setShowShare] = useState(false)
  const pollRef = useRef(null)

  useEffect(() => {
    loadQuestion()
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  async function loadQuestion() {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('is_active', true)
      .maybeSingle()

    if (error || !data) {
      setQuestion(null)
      setLoading(false)
      return
    }

    setQuestion(data)

    const storedVote = localStorage.getItem(`vote_${data.id}`)
    if (storedVote) {
      setVoted(true)
      setChoice(storedVote)
      await loadCounts(data.id)
    }

    setLoading(false)
  }

  async function loadCounts(questionId) {
    const { data } = await supabase.rpc('get_vote_counts', { p_question_id: questionId })
    if (data && data.length > 0) setCounts(data[0])
  }

  async function handleVote(selectedChoice) {
    if (voting || voted) return
    setVoting(true)

    const { error } = await supabase
      .from('votes')
      .insert({ question_id: question.id, choice: selectedChoice })

    if (!error) {
      localStorage.setItem(`vote_${question.id}`, selectedChoice)
      setChoice(selectedChoice)
      await loadCounts(question.id)
      setVoted(true)
      pollRef.current = setInterval(() => loadCounts(question.id), 30000)
    }

    setVoting(false)
  }

  if (loading) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-20 text-center">
        <p className="text-stone-400 text-sm">Loading...</p>
      </main>
    )
  }

  if (!question) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-20 text-center">
        <p className="text-4xl mb-4">🤔</p>
        <p className="text-xl font-bold text-stone-800 mb-2">No question this week.</p>
        <p className="text-stone-500 text-sm">
          Check back soon. Have an idea?{' '}
          <Link to="/suggest" className="text-garnet underline">
            Suggest one.
          </Link>
        </p>
      </main>
    )
  }

  return (
    <main className="max-w-2xl mx-auto px-6 py-12">
      <p className="text-xs text-stone-400 uppercase tracking-widest mb-3">{question.week_label}</p>
      <h1 className="text-3xl font-bold text-stone-900 leading-tight mb-10">
        {question.question_text}
      </h1>

      {!voted ? (
        <div className="flex flex-col gap-4">
          <button
            onClick={() => handleVote('a')}
            disabled={voting}
            className="w-full py-5 px-6 bg-garnet text-white rounded-2xl font-semibold text-lg hover:bg-garnet-dark transition-colors disabled:opacity-50 active:scale-95"
          >
            {question.option_a_label}
          </button>
          <button
            onClick={() => handleVote('b')}
            disabled={voting}
            className="w-full py-5 px-6 border-2 border-garnet text-garnet rounded-2xl font-semibold text-lg hover:bg-garnet hover:text-white transition-colors disabled:opacity-50 active:scale-95"
          >
            {question.option_b_label}
          </button>
          {voting && (
            <p className="text-center text-xs text-stone-400">Submitting vote...</p>
          )}
        </div>
      ) : counts ? (
        <div>
          <ResultBars
            optionA={question.option_a_label}
            optionB={question.option_b_label}
            counts={counts}
            userChoice={choice}
          />
          <button
            onClick={() => setShowShare((s) => !s)}
            className="mt-8 text-sm text-garnet hover:underline transition-all"
          >
            {showShare ? 'Hide share card' : 'Share to Teams'}
          </button>
          {showShare && <ShareCard question={question} counts={counts} />}
        </div>
      ) : null}
    </main>
  )
}
