import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LayarMemuat } from './Memuat'

// Tanpa prop `peran`: cukup sudah login.
// Dengan prop `peran`: hanya peran itu yang boleh masuk.
export default function RequireAuth({ peran, children }) {
  const { user, memuat } = useAuth()
  const lokasi = useLocation()

  if (memuat) return <LayarMemuat pesan="Memeriksa sesi..." />
  if (!user) return <Navigate to="/masuk" replace state={{ dari: lokasi.pathname }} />
  if (peran && user.peran !== peran) return <Navigate to="/app" replace />
  return children
}