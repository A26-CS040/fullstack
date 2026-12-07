import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('dashboard exposes only the owner prediction entry and no stale CSV prediction tab', async () => {
  const source = await readFile(new URL('./src/pages/Dashboard.jsx', import.meta.url), 'utf8')
  assert.match(source, /owner && <button.*setActiveTab/)
  assert.match(source, /owner && activeTab === "prediksi" && <Forecast \/>/)
  assert.doesNotMatch(source, /TAB 5: PREDIKSI|Prediksi 7 Hari \(CSV\)|prediksi_7_hari\.csv|label: "Prediksi 7 hari"/)
  assert.match(source, /Fitur Train \(CSV\)/)
  assert.match(source, /Fitur Test \(CSV\)/)
})

test('forecast offers horizons one through seven days', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { default: Forecast } = await server.ssrLoadModule('/src/components/Forecast.jsx')
    const html = renderToStaticMarkup(React.createElement(Forecast))
    const options = [...html.matchAll(/<option value="(\d+)"[^>]*>(\d+) hari<\/option>/g)]
    assert.deepEqual(options.map(([, value, label]) => [Number(value), Number(label)]), Array.from({ length: 7 }, (_, i) => [i + 1, i + 1]))
  } finally { await server.close() }
})
