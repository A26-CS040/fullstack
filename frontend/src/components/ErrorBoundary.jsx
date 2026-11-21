import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Halaman error:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <h2 className="text-base font-semibold text-rose-800">Halaman ini mengalami error</h2>
        <p className="mt-2 text-sm text-rose-700">
          Pesan error (kirim ke tim jika perlu):
        </p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-white p-4 text-xs text-rose-800">
          {String(this.state.error?.message ?? this.state.error)}
        </pre>
        <button
          onClick={() => this.setState({ error: null })}
          className="mt-4 rounded-xl bg-ink-900 px-4 py-2 text-sm font-medium text-gold-300 transition hover:bg-ink-700"
        >
          Coba lagi
        </button>
      </div>
    )
  }
}