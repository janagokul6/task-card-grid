import { useState, useEffect } from 'react'

export default function Card({ card, index, onRetry }) {
  if (card.status === 'waiting') {
    return null
  }

  const num = index + 1

  if (card.status === 'loading') {
    return (
      <div className="card-enter bg-white border border-gray-200 rounded-lg p-4 sm:p-5 mb-3 sm:mb-4 animate-pulse">
        <p className="text-xs text-gray-400 mb-2">Card {num} of 3</p>
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-3"></div>
        <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
        <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
        <div className="h-3 bg-gray-200 rounded w-3/4"></div>
      </div>
    )
  }

  if (card.status === 'error') {
    return (
      <div className="card-enter bg-red-50 border border-red-300 rounded-lg p-4 sm:p-5 mb-3 sm:mb-4">
        <p className="text-xs text-red-400 mb-1">Card {num} of 3</p>
        <p className="text-sm text-red-700 mb-3">{card.message}</p>
        <button
          onClick={onRetry}
          className="bg-red-600 text-white px-3 py-1.5 rounded text-sm hover:bg-red-700 w-full sm:w-auto"
        >
          Retry
        </button>
      </div>
    )
  }

  return <ReadyCard card={card} num={num} />
}

function ReadyCard({ card, num }) {
  const [shownTitle, setShownTitle] = useState('')
  const [shownConcept, setShownConcept] = useState('')
  const [shownFact, setShownFact] = useState('')

  useEffect(() => {
    setShownTitle('')
    setShownConcept('')
    setShownFact('')

    let dead = false
    const timers = []

    runType(card.title, setShownTitle, 20, timers, () => {
      if (dead) return
      runType(card.concept, setShownConcept, 14, timers, () => {
        if (dead) return
        runType(card.fact, setShownFact, 14, timers, () => {})
      })
    })

    return () => {
      dead = true
      timers.forEach(clearInterval)
    }
  }, [card.title, card.concept, card.fact])

  const onTitle = shownTitle.length < card.title.length
  const onConcept = !onTitle && shownConcept.length < card.concept.length
  const onFact = !onTitle && !onConcept && shownFact.length < card.fact.length

  return (
    <div className="card-enter bg-white border border-gray-200 rounded-lg p-4 sm:p-5 mb-3 sm:mb-4 shadow-sm">
      <p className="text-xs text-gray-400 mb-1">Card {num} of 3</p>
      <h3 className="font-semibold text-gray-800 mb-2 text-base sm:text-lg min-h-[1.5rem]">
        {shownTitle}
        {onTitle && <span className="typing-cursor">|</span>}
      </h3>
      <p className="text-sm text-gray-600 mb-3 leading-relaxed min-h-[2.5rem]">
        {shownConcept}
        {onConcept && <span className="typing-cursor">|</span>}
      </p>
      <p className="text-xs sm:text-sm text-blue-600 italic min-h-[1.25rem]">
        {shownFact}
        {onFact && <span className="typing-cursor">|</span>}
      </p>
    </div>
  )
}

function runType(text, setter, speed, timers, done) {
  let i = 0
  const id = setInterval(() => {
    i++
    setter(text.slice(0, i))
    if (i >= text.length) {
      clearInterval(id)
      done()
    }
  }, speed)
  timers.push(id)
}
