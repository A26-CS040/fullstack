export async function loadDashboardData(get) {
  const data = await get('/dashboard/data')
  if (!Array.isArray(data)) {
    throw new Error('Respons data dashboard tidak valid.')
  }
  return data
}
