import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('summary displays loading, Gemini, cache, report date and fallback', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { RingkasanAIContent } = await server.ssrLoadModule('/src/components/RingkasanAI.jsx')
    const render = result => renderToStaticMarkup(React.createElement(RingkasanAIContent, { result }, 'Pendapatan terfilter'))
    assert.match(render({ loading: true }), /Memuat ringkasan/)
    const data = { ringkasan: 'Penjualan hari ini baik.', sumberRingkasan: 'gemini', dariCache: true, tanggalLaporan: '2026-12-09' }
    const html = render({ data })
    assert.match(html, /Penjualan hari ini baik\./)
    assert.match(html, /Gemini AI/)
    assert.match(html, /Cache/i)
    assert.match(html, /2026-12-09/)
    assert.match(html, /tidak mengikuti filter dashboard/i)
    assert.doesNotMatch(html, /Pendapatan terfilter/)
    assert.doesNotMatch(render({ data: { ...data, dariCache: false } }), /Cache/i)
    assert.match(render({ data: { ...data, tanggalLaporan: null } }), /Tanggal laporan: tidak tersedia/)
    for (const result of [{ error: true }, { data: { ...data, sumberRingkasan: 'fallback_template' } }, { data: { ...data, ringkasan: '  ' } }, {}]) {
      const fallback = render(result)
      assert.match(fallback, /Insight otomatis/)
      assert.match(fallback, /Pendapatan terfilter/)
      assert.match(fallback, /Alasan ringkasan Gemini tidak tampil/)
      assert.doesNotMatch(fallback, /Gemini AI|Cache/i)
    }
  } finally { await server.close() }
})

test('dashboard embeds filtered fallback; owner requests unfiltered endpoint', async () => {
  const dashboard = await readFile(new URL('./src/pages/Dashboard.jsx', import.meta.url), 'utf8')
  const component = await readFile(new URL('./src/components/RingkasanAI.jsx', import.meta.url), 'utf8')
  assert.match(dashboard, /peakPeriod\s*&&\s*lowPeriod\s*&&\s*\([\s\S]*?<RingkasanAI owner=\{owner\}>[\s\S]*?peakPeriod\.label[\s\S]*?lowPeriod\.label[\s\S]*?<\/RingkasanAI>/)
  assert.match(component, /if\s*\(!owner\)\s*return[\s\S]*?api\.get\(['"]\/analitik\/ringkasan['"]\)/)
  assert.match(component, /\},\s*\[owner\]\)/)
})
