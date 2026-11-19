
'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  BookOpen,
  LogOut,
  Menu,
  X,
  Monitor,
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

  const menuItems = [
    {
      name: 'Dashboard Overview',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      name: 'Manajemen Kandidat',
      href: '/kandidat',
      icon: Users,
    },
    {
      name: 'Bank Soal Psikotes',
      href: '/bank-soal',
      icon: BookOpen,
    },
  ]

  const handleLogout = () => {
    localStorage.removeItem('access_token')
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
          const isActive = pathname === item.href

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.name : ''}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-900/30'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              } ${isCollapsed ? 'justify-center' : ''}`}
            >
              <Icon size={21} className="shrink-0" />

              {!isCollapsed && (
                <span className="text-sm font-medium">
                  {item.name}
                </span>
              )}
            </Link>
          )
        })}
      </nav>


{/* Profil Pengguna dan Logout */}
<div className="border-t border-white/10 p-3">
  <div
    className={`flex items-center gap-3 rounded-xl px-2 py-3 ${
      isCollapsed ? 'justify-center' : ''
    }`}
  >
    {/* Satu Avatar Pengguna */}
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-[#080D19] text-sm font-semibold text-white">
      N
    </div>

    {/* Informasi Pengguna */}
    {!isCollapsed && (
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-white">
          Recruitment Team
        </p>
        <p className="truncate text-[10px] text-slate-400">
          hr@perusahaan.com
        </p>
      </div>
    )}

    {/* Logout */}
    <button
      type="button"
      onClick={handleLogout}
      title="Logout"
      className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
    >
      <LogOut size={17} />
    </button>
  </div>
</div>
</aside>
)
}
