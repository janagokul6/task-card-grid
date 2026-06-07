import { GoogleGenerativeAI } from '@google/generative-ai'
import OpenAI from 'openai'

export async function generateCard(topic, cardNum) {
  const provider = process.env.AI_PROVIDER || 'gemini'

  if (provider === 'openai' && process.env.OPENAI_API_KEY) {
    return callOpenAI(topic, cardNum)
  }

  const key = process.env.GEMINI_API_KEY

  if (!key) {
    return getMockCard(topic, cardNum)
  }

  const genAI = new GoogleGenerativeAI(key)
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const model = genAI.getGenerativeModel({ model: modelName })

  const prompt = buildPrompt(topic, cardNum)

  const result = await model.generateContent(prompt)
  const text = result.response.text()

  const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim()
  const parsed = JSON.parse(cleaned)

  return {
    title: parsed.title,
    concept: parsed.concept,
    fact: parsed.fact
  }
}

function getMockCard(topic, cardNum) {
  return {
    title: topic + ' — Part ' + cardNum,
    concept: 'This is a mock key concept about ' + topic + '. Card number ' + cardNum + ' covers basics you would learn in an intro class.',
    fact: 'Fun fact: ' + topic + ' is more interesting than you think!'
  }
}

async function callOpenAI(topic, cardNum) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

  const result = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: buildPrompt(topic, cardNum) }]
  })

  const text = result.choices[0].message.content
  const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim()
  const parsed = JSON.parse(cleaned)

  return {
    title: parsed.title,
    concept: parsed.concept,
    fact: parsed.fact
  }
}

function buildPrompt(topic, cardNum) {
  return `Make learning card ${cardNum} of 3 about "${topic}". Return ONLY valid JSON with no markdown: {"title":"...","concept":"2-3 sentences explaining a key concept","fact":"one fun fact"}`
}
