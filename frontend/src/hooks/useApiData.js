import { useEffect, useState } from 'react'
import { api } from '../api'
import { useTransaksi } from '../context/TransaksiContext'

export function useApiData(path) {
  const { versi } = useTransaksi()
  const kunci = `${path}|${versi}`
  const [hasil, setHasil] = useState({ kunci: null, data: null, galat: '' })

  useEffect(() => {
    let batal = false
    api
      .get(path)
      .then((data) => {
        if (!batal) setHasil({ kunci, data, galat: '' })
      })
      .catch((e) => {
        if (!batal) setHasil((h) => ({ kunci, data: h.data, galat: e.message }))
      })
    return () => {
      batal = true
    }
  }, [path, kunci])

  const terkini = hasil.kunci === kunci
  return { data: hasil.data, galat: terkini ? hasil.galat : '', memuat: !terkini }
}