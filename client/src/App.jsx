import { useState, useRef } from 'react'
import Card from './Card.jsx'

function App() {
  const [topic, setTopic] = useState('')
  const [status, setStatus] = useState('')
  const [cards, setCards] = useState([])
  const [done, setDone] = useState(false)
  const [mode, setMode] = useState('success')
  const [generating, setGenerating] = useState(false)
  const wsRef = useRef(null)

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-10 px-4 sm:px-6">
      <div className="max-w-xl mx-auto w-full">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6 text-center px-2">
          AI Learning Card Generator
        </h1>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 mb-4 sm:mb-5">
          <div className="flex gap-2">
            <button
              onClick={() => setMode('success')}
              className={mode === 'success' ? 'px-3 py-1.5 rounded text-sm bg-green-600 text-white' : 'px-3 py-1.5 rounded text-sm bg-gray-200 text-gray-700'}
            >
              Success
            </button>
            <button
              onClick={() => setMode('failure')}
              className={mode === 'failure' ? 'px-3 py-1.5 rounded text-sm bg-red-600 text-white' : 'px-3 py-1.5 rounded text-sm bg-gray-200 text-gray-700'}
            >
              Failure
            </button>
          </div>
          <span className={mode === 'success' ? 'text-xs font-medium px-2.5 py-1 rounded-full bg-green-100 text-green-700' : 'text-xs font-medium px-2.5 py-1 rounded-full bg-red-100 text-red-700'}>
            Demo: {mode === 'success' ? 'Success' : 'Failure'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2 mb-4 sm:mb-5">
          <input
            type="text"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value)
              setStatus('')
            }}
            placeholder="Photosynthesis"
            className="flex-1 border border-gray-300 rounded px-3 py-2.5 text-sm w-full"
          />
          <button
            onClick={() => handleGenerate(topic, mode, setStatus, setCards, setDone, setGenerating, wsRef)}
            disabled={generating}
            className={generating ? 'bg-gray-400 text-white px-4 py-2.5 rounded text-sm w-full sm:w-auto shrink-0 cursor-not-allowed' : 'bg-blue-600 text-white px-4 py-2.5 rounded text-sm hover:bg-blue-700 w-full sm:w-auto shrink-0'}
          >
            {generating ? 'Generating…' : 'Generate'}
          </button>
        </div>

        <div className="mb-4 sm:mb-5">
          {cards.length === 0 && (
            <div className="border border-dashed border-gray-300 rounded-lg p-6 sm:p-10 text-center bg-white">
              <EmptyIcon />
              <p className="text-gray-500 text-sm mt-3">Enter a topic and hit Generate</p>
              <p className="text-gray-400 text-xs mt-1">Your learning cards will stream in here</p>
            </div>
          )}
          {cards.map((card, i) => (
            <Card
              key={i}
              index={i}
              card={card}
              onRetry={() => handleRetry(topic, wsRef, setStatus, setCards, setDone, setGenerating)}
            />
          ))}
        </div>

        {done && (
          <p className="text-sm text-green-600 text-center font-medium px-2">All cards ready!</p>
        )}

        {status && !done && (
          <p className={'text-sm text-center px-2 ' + (status === 'Please enter a topic' ? 'text-red-600' : 'text-gray-600')}>{status}</p>
        )}
      </div>
    </div>
  )
}

export default App

function EmptyIcon() {
  return (
    <svg className="w-12 h-12 sm:w-14 sm:h-14 mx-auto text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  )
}

function getWsUrl() {
  if (import.meta.env.DEV) {
    return 'ws://localhost:8080'
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return proto + '//' + window.location.host
}

function handleGenerate(topic, mode, setStatus, setCards, setDone, setGenerating, wsRef) {
  if (topic.trim() === '') {
    setStatus('Please enter a topic')
    return
  }

  setGenerating(true)
  setDone(false)
  setCards([
    { status: 'waiting' },
    { status: 'waiting' },
    { status: 'waiting' }
  ])
  setStatus('Connecting…')

  const ws = new WebSocket(getWsUrl())
  wsRef.current = ws

  ws.onopen = () => {
    setStatus('Generating cards…')
    ws.send(JSON.stringify({ action: 'generate', topic: topic, mode: mode }))
  }

  ws.onmessage = (event) => {
    handleWsMessage(event, setStatus, setCards, setDone, setGenerating)
  }

  ws.onerror = () => {
    setStatus('Connection failed')
    setGenerating(false)
  }
}

function handleRetry(topic, wsRef, setStatus, setCards, setDone, setGenerating) {
  setGenerating(true)
  setStatus('Retrying card 3…')
  setDone(false)

  wsRef.current.send(JSON.stringify({
    action: 'retry',
    cardIndex: 2,
    topic: topic
  }))
}

function handleWsMessage(event, setStatus, setCards, setDone, setGenerating) {
  const data = JSON.parse(event.data)

  if (data.type === 'card_loading') {
    setStatus('Generating card ' + (data.index + 1) + ' of 3…')
    setCards(prev => {
      const copy = [...prev]
      copy[data.index] = { status: 'loading' }
      return copy
    })
  }

  if (data.type === 'card_ready') {
    setCards(prev => {
      const copy = [...prev]
      copy[data.index] = {
        status: 'ready',
        title: data.title,
        concept: data.concept,
        fact: data.fact
      }
      return copy
    })
  }

  if (data.type === 'card_error') {
    setStatus('')
    setGenerating(false)
    setCards(prev => {
      const copy = [...prev]
      copy[data.index] = { status: 'error', message: data.message }
      return copy
    })
  }

  if (data.type === 'all_done') {
    setDone(true)
    setStatus('')
    setGenerating(false)
  }
}
