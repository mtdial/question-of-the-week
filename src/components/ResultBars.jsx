import { useEffect, useState } from 'react'

export default function ResultBars({ optionA, optionB, counts, userChoice }) {
  const [animated, setAnimated] = useState(false)

  const total = Number(counts.total) || 0
  const countA = Number(counts.count_a) || 0
  const countB = Number(counts.count_b) || 0
  const pctA = total > 0 ? Math.round((countA / total) * 100) : 0
  const pctB = total > 0 ? Math.round((countB / total) * 100) : 0

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 80)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="space-y-5">
      <Bar
        label={optionA}
        count={countA}
        pct={pctA}
        animated={animated}
        isUserChoice={userChoice === 'a'}
      />
      <Bar
        label={optionB}
        count={countB}
        pct={pctB}
        animated={animated}
        isUserChoice={userChoice === 'b'}
      />
      <p className="text-xs text-stone-400 text-right pt-1">
        {total} {total === 1 ? 'vote' : 'votes'} total
      </p>
    </div>
  )
}

function Bar({ label, count, pct, animated, isUserChoice }) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1.5">
        <span className={`font-semibold text-sm ${isUserChoice ? 'text-garnet' : 'text-stone-700'}`}>
          {label}
          {isUserChoice && <span className="ml-2 text-xs font-normal text-garnet opacity-70">your vote</span>}
        </span>
        <span className="text-stone-600 font-semibold text-sm tabular-nums">{pct}%</span>
      </div>
      <div className="h-3 bg-stone-200 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: animated ? `${pct}%` : '0%',
            backgroundColor: isUserChoice ? '#73000A' : '#a8a29e',
          }}
        />
      </div>
      <p className="text-xs text-stone-400 mt-1">
        {count} {count === 1 ? 'vote' : 'votes'}
      </p>
    </div>
  )
}
