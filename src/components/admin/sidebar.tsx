'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, Users, BookOpen, Monitor, LogOut, Award, SlidersHorizontal } from 'lucide-react'

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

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
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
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
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 font-bold text-xs tracking-wider shrink-0">
            HR
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-white truncate">Recruitment Team</p>
            <p className="text-[10px] text-slate-400 truncate">hr@perusahaan.com</p>
          </div>
        </div>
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
