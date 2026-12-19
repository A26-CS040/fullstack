import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('chatbot renders accessible question form and current database examples', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { default: ChatbotRAG } = await server.ssrLoadModule('/src/components/ChatbotRAG.jsx')
    const html = renderToStaticMarkup(React.createElement(ChatbotRAG))
    assert.match(html, /<form/)
    assert.match(html, /<label[^>]*>.*Pertanyaan/i)
    assert.match(html, /maxLength="2000"/i)
    assert.match(html, /PostgreSQL/)
    assert.match(html, /omzet minggu ini/i)
    assert.match(html, /stok saat ini/i)
    assert.doesNotMatch(html, /Snapshot|2027-01-01/)
    assert.equal((html.match(/type="button"/g) || []).length, 3)
  } finally { await server.close() }
})

test('answer renders paragraphs, lists and bold safely', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { ChatbotAnswer } = await server.ssrLoadModule('/src/components/ChatbotRAG.jsx')
    const html = renderToStaticMarkup(React.createElement(ChatbotAnswer, { text: 'Ringkasan **penjualan**\n\n- Cincin\n- Gelang\n\n1. Baru\n2. Lama\n\n<script>alert(1)</script>' }))
    assert.match(html, /<strong>penjualan<\/strong>/)
    assert.match(html, /<ul[^>]*><li>Cincin<\/li><li>Gelang<\/li><\/ul>/)
    assert.match(html, /<ol[^>]*><li>Baru<\/li><li>Lama<\/li><\/ol>/)
    assert.match(html, /&lt;script&gt;/)
    assert.doesNotMatch(html, /<script>/)
  } finally { await server.close() }
})

test('chat request validates question and sends trimmed value', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { askChatbot } = await server.ssrLoadModule('/src/components/ChatbotRAG.jsx')
    const calls = []
    const post = async (...args) => { calls.push(args); return { answer: 'Jawaban', sources: ['Data'] } }
    assert.equal(await askChatbot('  ', post), null)
    assert.equal(await askChatbot('x'.repeat(2001), post), null)
    assert.deepEqual(await askChatbot('  tren  ', post), { answer: 'Jawaban', sources: ['Data'] })
    assert.deepEqual(calls, [['/analitik/chat', { question: 'tren' }]])
    await assert.rejects(askChatbot('tren', async () => { throw new Error('Gagal') }), /Gagal/)
  } finally { await server.close() }
})

test('chatbot has a separate owner-only route and sidebar menu', async () => {
  const dashboard = await readFile(new URL('./pages/Dashboard.jsx', import.meta.url), 'utf8')
  const app = await readFile(new URL('./App.jsx', import.meta.url), 'utf8')
  const sidebar = await readFile(new URL('./components/Sidebar.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(dashboard, /ChatbotRAG/)
  assert.match(app, /path="chatbot"[\s\S]*?<RequireAuth peran="owner">\s*<ChatbotRAG\s*\/>/)
  assert.match(sidebar, /owner: true,[\s\S]*?to: '\/app\/chatbot'/)
})
