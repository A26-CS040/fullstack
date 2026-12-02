import { ShoppingBag, Repeat, Wallet, Receipt } from 'lucide-react'

// masuk: true  -> menambah saldo kas
// masuk: false -> mengurangi saldo kas
export const jenisTransaksi = {
  penjualan: { label: 'Penjualan', ikon: ShoppingBag, masuk: true, path: '/app/penjualan' },
  buyback: { label: 'Buyback', ikon: Repeat, masuk: false, path: '/app/buyback' },
  kas_masuk: { label: 'Kas masuk', ikon: Wallet, masuk: true, path: '/app/kas-masuk' },
  kas_keluar: { label: 'Kas keluar', ikon: Receipt, masuk: false, path: '/app/kas-keluar' },
}