import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('forecast displays API ranges and fallback source', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { ForecastResult } = await server.ssrLoadModule('/src/components/Forecast.jsx')
    const data = { sumberPrediksi: 'fallback', versiModel: 'v1', marginErrorGram: 0.5, prediksi: [{ tanggal: '2026-12-09', prediksiBerat: 2, rentangBerat: { min: 1, max: 3 }, estimasiOmzet: 2000, rentangOmzet: { min: 1000, max: 3000 } }], ringkasanHorizon: { totalPrediksiBerat: 2, rentangTotalBerat: { min: 1, max: 3 }, totalEstimasiOmzet: 2000, rentangTotalOmzet: { min: 1000, max: 3000 } } }
    const html = renderToStaticMarkup(React.createElement(ForecastResult, { data }))
    assert.match(html, /fallback/i)
    assert.match(html, /1,00.*3,00/)
    assert.match(html, /Rp1\.000.*Rp3\.000/)
    assert.match(html, /v1/)
  } finally { await server.close() }
})
