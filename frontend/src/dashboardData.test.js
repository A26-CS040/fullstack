import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadDashboardData } from './dashboardData.js'

test('memuat 8362 transaksi dashboard dan menolak respons tidak valid', async () => {
  const transaksi = Array.from({ length: 8362 }, (_, i) => ({ id: i }))
  assert.equal((await loadDashboardData(async (path) => {
    assert.equal(path, '/dashboard/data')
    return transaksi
  })).length, 8362)
  await assert.rejects(() => loadDashboardData(async () => ({ transaksi })), /tidak valid/i)
})
