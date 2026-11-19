
'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Inter } from 'next/font/google'
import { Sidebar } from '@/components/admin/sidebar'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
})

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    // Proteksi sesi login admin
    const token = localStorage.getItem('access_token')

    if (!token) {
      router.replace('/login')
    }
  }, [router])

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
