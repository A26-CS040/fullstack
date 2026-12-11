import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('insight card shows Gemini report with date and filter warning', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { RingkasanAIContent } = await server.ssrLoadModule('/src/components/RingkasanAI.jsx')
    const html = renderToStaticMarkup(React.createElement(RingkasanAIContent, {
      result: { data: { sumberRingkasan: 'gemini', ringkasan: 'Laporan Gemini', tanggalLaporan: '2026-12-09' } },
      children: 'Insight terfilter',
    }))
    assert.match(html, /Laporan Gemini/)
    assert.match(html, /2026-12-09/)
    assert.match(html, /tidak mengikuti filter/i)
    assert.doesNotMatch(html, /Insight terfilter/)
  } finally { await server.close() }
})

test('loading and invalid responses use filtered fallback', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { RingkasanAIContent, default: RingkasanAI } = await server.ssrLoadModule('/src/components/RingkasanAI.jsx')
    const render = result => renderToStaticMarkup(React.createElement(RingkasanAIContent, { result }, 'Insight terfilter'))
    assert.match(render({ loading: true }), /Memuat ringkasan AI/)
    for (const result of [{ error: true }, {}, { data: null }, { data: { sumberRingkasan: 'fallback_template', ringkasan: 'Template' } }, { data: { sumberRingkasan: 'gemini', ringkasan: '  ' } }, { data: { sumberRingkasan: 'gemini', ringkasan: 12 } }, { data: { ringkasan: 'Tidak valid' } }]) {
      const html = render(result)
      assert.match(html, /Insight otomatis/)
      assert.match(html, /Insight terfilter/)
      assert.doesNotMatch(html, /Template|Tidak valid/)
    }
    assert.match(renderToStaticMarkup(React.createElement(RingkasanAI, { owner: false }, 'Insight terfilter')), /Insight otomatis/)
  } finally { await server.close() }
})
