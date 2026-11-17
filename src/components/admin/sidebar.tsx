'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, Users, BookOpen, Monitor, LogOut, Award, SlidersHorizontal } from 'lucide-react'

export function Sidebar() {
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
        window.dispatchEvent(new Event('profileUpdated'))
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

    // fetch data
    const syncProfile = async () => {
      try {
        const token = localStorage.getItem('access_token')
        if (!token) return
        const res = await fetch('/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        })
        const json = await res.json()
        if (json.success && json.data) {
          setUserProfile({
            full_name: json.full_name || 'Admin User',
            role: json.role === 'superadmin' ? 'Super Admin' : 'HR Admin',
            email: json.email || 'admin@perusahaan.com',
          })
          localStorage.setItem('admin_user', JSON.stringify(json.data))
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

  const navItems = [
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

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (e) {
      // ignore
    } finally {
      localStorage.removeItem('access_token')
      localStorage.removeItem('admin_user')
      document.cookie = 'access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
      router.refresh()
      router.push('/login')
    }
  }

  return (
    <aside className="w-64 bg-[#0F172A] text-slate-300 flex flex-col justify-between shrink-0 fixed h-screen z-20">
      <div>
        {/* Logo dan judul */}
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-white text-base leading-tight tracking-wide">
              PsychoTest HR
            </h1>
            <p className="text-xs text-slate-400 font-medium">Enterprise Edition</p>
          </div>
        </div>

        {/* Menu Navigasi */}
        <nav className="mt-4 px-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname.startsWith(item.href)

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Profil HR & Tombol Logout */}
      <div className="p-3 border-t border-slate-800/80 m-3 bg-slate-900/60 rounded-xl flex items-center justify-between">
        <Link href="/profile"
          className="flex items-center gap-2.5 overflow-hidden flex-1 group hover:opacity-90 transition-opacity"
          title="Buka Pengaturan Profil"
        >
          {/* avatar dinamis */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 border border-indigo-400/30 flex items-center justify-center text-white font-bold text-xs tracking-wider shrink-0 shadow-xs">
            {getInitials(userProfile.full_name)}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-white truncate group-hover:text-indigo-300 transition-colors">
              {userProfile.full_name}
            </p>
            <p className="text-[10px] text-slate-400 truncate">{userProfile.role}</p>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          title="Keluar / Logout"
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition-colors shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  )
}
