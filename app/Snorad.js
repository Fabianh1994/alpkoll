'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

/** "Mest snö i Alperna till måndag: Les Deux Alpes, 30–85 cm ›" ovanför ortlistan. */
export default function Snorad() {
  const [rad, setRad] = useState(null)

  useEffect(() => {
    let kvar = true
    fetch('/api/snorapport').then((s) => s.json()).then((s) => { if (kvar) setRad(s.rad) }).catch(() => {})
    return () => { kvar = false }
  }, [])

  // Utan prognos leder raden ändå till sidan, så att inget hoppar när den kommer.
  return (
    <p style={{ fontFamily: 'var(--font-body)', fontSize: 16, lineHeight: 1.5, minHeight: 48, margin: '0 0 28px' }}>
      <Link href="/snorapport" className="hem-guide" style={{ color: '#f0ece4', textDecoration: 'none' }}>
        {rad
          ? <>Mest snö i Alperna till {rad.dag}: <span style={{ color: '#D4A574', fontWeight: 600 }}>{rad.ort}, <span style={{ whiteSpace: 'nowrap' }}>{rad.cm} ›</span></span></>
          : <>Var kommer det mest snö? <span style={{ color: '#D4A574' }}>›</span></>}
      </Link>
    </p>
  )
}
