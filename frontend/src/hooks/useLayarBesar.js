import { useSyncExternalStore } from 'react'

const QUERY = '(min-width: 1024px)'

const langganan = (aksi) => {
  const m = window.matchMedia(QUERY)
  m.addEventListener('change', aksi)
  return () => m.removeEventListener('change', aksi)
}

// true jika lebar layar mulai dari 1024px, yaitu saat menu tampil sebagai sidebar tetap
export const useLayarBesar = () =>
  useSyncExternalStore(langganan, () => window.matchMedia(QUERY).matches, () => true)