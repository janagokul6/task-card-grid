import dotenv from 'dotenv'
import { createServer } from 'http'
import { readFileSync, existsSync, statSync } from 'fs'
import { join, extname, dirname } from 'path'
import { fileURLToPath } from 'url'
import { WebSocketServer } from 'ws'
import { generateCard } from './ai.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

dotenv.config({ path: join(__dirname, '../.env') })
const PORT = process.env.PORT || 8080
const staticDir = process.env.STATIC_DIR || join(__dirname, '../client/dist')

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
}

const httpServer = createServer((req, res) => {
  if (!existsSync(staticDir)) {
    res.writeHead(404)
    res.end('not found')
    return
  }

  let filePath = join(staticDir, req.url === '/' ? 'index.html' : req.url)

  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(staticDir, 'index.html')
  }

  const ext = extname(filePath)
  const type = mimeTypes[ext] || 'application/octet-stream'

  res.writeHead(200, { 'Content-Type': type })
  res.end(readFileSync(filePath))
})

const wss = new WebSocketServer({ server: httpServer })

wss.on('connection', (ws) => {
  console.log('client connected')

  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString())

    if (msg.action === 'generate') {
      streamCards(ws, msg.topic, msg.mode)
    }

    if (msg.action === 'retry') {
      retryCard(ws, msg.topic, msg.cardIndex)
    }
  })
})

httpServer.listen(PORT, () => {
  console.log('Server on port ' + PORT)
  if (existsSync(staticDir)) {
    console.log('Serving static from ' + staticDir)
  }
})

async function streamCards(ws, topic, mode) {
  for (let i = 0; i < 3; i++) {
    ws.send(JSON.stringify({ type: 'card_loading', index: i }))

    await new Promise(r => setTimeout(r, 700))

    if (mode === 'failure' && i === 2) {
      ws.send(JSON.stringify({
        type: 'card_error',
        index: 2,
        message: 'Failed to generate card. Please try again.'
      }))
      return
    }

    try {
      const card = await generateCard(topic, i + 1)

      ws.send(JSON.stringify({
        type: 'card_ready',
        index: i,
        title: card.title,
        concept: card.concept,
        fact: card.fact
      }))
    } catch (err) {
      console.error('card generate failed:', err.message)
      ws.send(JSON.stringify({
        type: 'card_error',
        index: i,
        message: 'Failed to generate card. Please try again.'
      }))
      return
    }
  }

  ws.send(JSON.stringify({ type: 'all_done' }))
}

async function retryCard(ws, topic, cardIndex) {
  ws.send(JSON.stringify({ type: 'card_loading', index: cardIndex }))

  await new Promise(r => setTimeout(r, 700))

  try {
    const card = await generateCard(topic, cardIndex + 1)

    ws.send(JSON.stringify({
      type: 'card_ready',
      index: cardIndex,
      title: card.title,
      concept: card.concept,
      fact: card.fact
    }))

    ws.send(JSON.stringify({ type: 'all_done' }))
  } catch (err) {
    console.error('card retry failed:', err.message)
    ws.send(JSON.stringify({
      type: 'card_error',
      index: cardIndex,
      message: 'Failed to generate card. Please try again.'
    }))
  }
}
