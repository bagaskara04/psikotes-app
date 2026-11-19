
'use client'

import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { Inter } from 'next/font/google'
import { Sidebar } from '@/components/admin/sidebar'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
})

function subscribeToAuthChanges(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function getClientAuthSnapshot() {
  return Boolean(localStorage.getItem('access_token'))
}

function getServerAuthSnapshot(): null {
  return null
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const isAuthenticated = useSyncExternalStore(
    subscribeToAuthChanges,
    getClientAuthSnapshot,
    getServerAuthSnapshot,
  )
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    if (isAuthenticated === false) {
      router.replace('/login')
    }
  }, [isAuthenticated, router])

  // cegah render konten jika belum terontentikasi
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className={`${inter.className} min-h-screen bg-[#F8FAFC]`}>
      <Sidebar
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />

      {/* Konten halaman */}
      <div
        className={`min-h-screen transition-all duration-300 ${
          isCollapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        <main className="mx-auto max-w-7xl p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
