import { Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import RequireAuth from './components/RequireAuth'
import Landing from './pages/Landing'
import Masuk from './pages/Masuk'
import Dashboard from './pages/Dashboard'
import Transaksi from './pages/Transaksi'
import Stok from './pages/Stok'
import Laporan from './pages/Laporan'
import CekFisik from './pages/CekFisik'
import Riwayat from './pages/Riwayat'
import Pengaturan from './pages/Pengaturan'

export default function App() {
  return (
    <Routes>
      {/* Publik */}
      <Route path="/" element={<Landing />} />
      <Route path="/masuk" element={<Masuk />} />

      {/* Aplikasi (wajib login) */}
      <Route
        path="/app"
        element={
          <RequireAuth>
            <MainLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="transaksi" element={<Transaksi />} />
        <Route path="stok" element={<Stok />} />
        <Route path="laporan" element={<Laporan />} />
        <Route path="cek-fisik" element={<CekFisik />} />
        <Route path="riwayat" element={<Riwayat />} />
        <Route
          path="pengaturan"
          element={
            <RequireAuth peran="owner">
              <Pengaturan />
            </RequireAuth>
          }
        />
      </Route>

      {/* Alamat tidak dikenal -> beranda */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}