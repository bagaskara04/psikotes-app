
'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Award,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'

interface SidebarProps {
  isCollapsed: boolean
  setIsCollapsed: (value: boolean) => void
}

export function Sidebar({
  isCollapsed,
  setIsCollapsed,
}: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [userProfile, setUserProfile] = React.useState<{
    full_name: string
    role: string
    email: string
  }>({
    full_name: 'Admin User',
    role: 'HR Admin',
    email: 'admin@perusahaan.com'
  })

  React.useEffect(() => {
    const loadProfile = () => {
      try {
        const stored = localStorage.getItem('admin_user')
        if (stored) {
          const parsed = JSON.parse(stored)
          setUserProfile({
            full_name: parsed.full_name || 'Admin User',
            role: parsed.role === 'superadmin' ? 'Super Admin' : 'HR Admin',
            email: parsed.email || 'admin@perusahaan.com',
          })
        }
      } catch (e) {
        console.error(e)
      }
    }

    loadProfile()

    // fetch data terbaru dari /api/profile
    const syncProfile = async () => {
      try {
        const token = localStorage.getItem('access_token')
        if (!token) return
        const res = await fetch('/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        })
        const json = await res.json()
        if (json.success && json.data) {
          const d = json.data
          setUserProfile({
            full_name: d.full_name || 'Admin User',
            role: d.role === 'superadmin' ? 'Super Admin' : 'HR Admin',
            email: d.email || 'admin@perusahaan.com',
          })
          localStorage.setItem('admin_user', JSON.stringify(d))
        }
      } catch (e) {
        console.error(e)
      }
    }

    syncProfile()

    // Listener agar sidebar otomatis update atau menyesuaikan
    window.addEventListener('profileUpdated', loadProfile)
    return () => window.removeEventListener('profileUpdated', loadProfile)
  }, [])

  // Fungsi pembuat 2 huruf inisial
  const getInitials = (name: string) => {
    if (!name) return 'AD'
    const words = name.trim().split(' ')
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase()
    }
    return name.substring(0, 2).toUpperCase()
  }

  const menuItems = [
    {
      label: 'Dashboard Overview',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Peringkat & SPK',
      href: '/ranking',
      icon: Award,
    },
    {
      label: 'Kriteria & Bobot SPK',
      href: '/kriteria',
      icon: SlidersHorizontal,
    },
    {
      label: 'Manajemen Kandidat',
      href: '/kandidat',
      icon: Users,
    },
    {
      label: 'Bank Soal Psikotes',
      href: '/bank-soal',
      icon: BookOpen,
    },
  ]

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('admin_user')
    router.replace('/login')
  }

  return (
    <aside
      className={`fixed left-0 top-0 z-50 flex h-screen flex-col bg-[#0F172A] text-white transition-all duration-300 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Logo dan Header */}
      <div
        className={`flex min-h-[80px] items-center border-b border-white/10 ${
          isCollapsed
            ? 'flex-col justify-center gap-2 px-2 py-3'
            : 'justify-between px-4'
        }`}
      >
        {/* Logo */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
            <Monitor size={19} className="text-white" />
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-sm font-bold tracking-wide">
                PsychoTest HR
              </h1>
              <p className="whitespace-nowrap text-[10px] text-slate-400">
                Enterprise Edition
              </p>
            </div>
          )}
        </div>

        {/* Tombol Toggle */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="shrink-0 rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
          title={isCollapsed ? 'Perbesar sidebar' : 'Perkecil sidebar'}
        >
          {isCollapsed ? <Menu size={20} /> : <X size={20} />}
        </button>
      </div>

      {/* Menu Navigasi */}
      <nav className="flex-1 space-y-2 px-3 py-6">
        {!isCollapsed && (
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Main Menu
          </p>
        )}

        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`)

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Profil HR & Tombol Logout */}
      <div className="m-3 flex items-center justify-between rounded-xl border-t border-slate-800/80 bg-slate-900/60 p-3">
        <Link
          href="/profile"
          title="Pengaturan Profil & Akun"
          className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-lg p-1 -m-1 transition-colors hover:bg-slate-800/60"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-bold tracking-wider text-indigo-400">
            {getInitials(userProfile.full_name)}
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden">
              <p className="truncate text-xs font-semibold text-white">{userProfile.full_name}</p>
              <p className="truncate text-[10px] text-slate-400">{userProfile.email}</p>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          title="Keluar / Logout"
          className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-rose-400"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  )
}
