import { useRef, useState } from 'react'
import html2canvas from 'html2canvas'

export default function ShareCard({ question, counts }) {
  const cardRef = useRef(null)
  const [copying, setCopying] = useState(false)

  const total = Number(counts.total) || 0
  const countA = Number(counts.count_a) || 0
  const countB = Number(counts.count_b) || 0
  const pctA = total > 0 ? Math.round((countA / total) * 100) : 0
  const pctB = total > 0 ? Math.round((countB / total) * 100) : 0
  const appUrl = window.location.origin

  async function captureCard() {
    return html2canvas(cardRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
    })
  }

  async function handleDownload() {
    const canvas = await captureCard()
    const link = document.createElement('a')
    link.download = 'this-weeks-question.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  async function handleCopy() {
    setCopying(true)
    try {
      const canvas = await captureCard()
      canvas.toBlob(async (blob) => {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ])
          alert('Image copied. Paste it into Teams.')
        } catch {
          handleDownload()
        }
        setCopying(false)
      }, 'image/png')
    } catch {
      setCopying(false)
    }
  }

  return (
    <div className="mt-6">
      <p className="text-xs text-stone-400 mb-3 uppercase tracking-wide">Share card</p>

      <div
        ref={cardRef}
        style={{ width: '420px', backgroundColor: '#73000A', borderRadius: '12px', padding: '32px', fontFamily: 'system-ui, sans-serif' }}
      >
        <p style={{ fontSize: '10px', letterSpacing: '2px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginBottom: '12px', margin: '0 0 12px 0' }}>
          This Week's Question
        </p>
        <p style={{ fontSize: '20px', fontWeight: 'bold', color: 'white', lineHeight: '1.3', margin: '0 0 24px 0' }}>
          {question.question_text}
        </p>

        <div style={{ marginBottom: '24px' }}>
          {[
            { label: question.option_a_label, pct: pctA, count: countA },
            { label: question.option_b_label, pct: pctB, count: countB },
          ].map((opt, i) => (
            <div key={i} style={{ marginBottom: i === 0 ? '12px' : '0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'white', marginBottom: '5px' }}>
                <span>{opt.label}</span>
                <span style={{ fontWeight: 'bold' }}>{opt.pct}%</span>
              </div>
              <div style={{ height: '8px', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${opt.pct}%`, backgroundColor: 'white', borderRadius: '4px' }} />
              </div>
            </div>
          ))}
        </div>

        <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', margin: 0 }}>
          {total} votes so far. Go vote at {appUrl}
        </p>
      </div>

      <div className="flex gap-3 mt-3">
        <button
          onClick={handleCopy}
          disabled={copying}
          className="text-sm px-4 py-2 bg-stone-800 text-white rounded-lg hover:bg-stone-700 disabled:opacity-50 transition-colors"
        >
          {copying ? 'Copying...' : 'Copy image'}
        </button>
        <button
          onClick={handleDownload}
          className="text-sm px-4 py-2 border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
        >
          Download
        </button>
      </div>
    </div>
  )
}
