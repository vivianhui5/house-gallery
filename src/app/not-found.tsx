import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="wrap" style={{ padding: '120px 32px' }}>
      <div className="eyebrow muted">Not found</div>
      <h1 style={{ fontSize: 36, fontWeight: 500, letterSpacing: '-0.02em', margin: '12px 0 24px' }}>
        That page isn’t here.
      </h1>
      <Link href="/" className="ul">← Back to the house</Link>
    </main>
  )
}
