'use client'

import React, { useEffect, useState } from 'react'
import { Users, BookOpen, CheckCircle, Clock, Loader2 } from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalPackages: 0,
    totalCandidates: 0,
    completedTests: 0,
    inProgressTests: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [pkgRes, candRes] = await Promise.all([
          fetch('/api/packages'),
          fetch('/api/candidates'),
        ])

        const pkgJson = await pkgRes.json()
        const candJson = await candRes.json()

        const packages = pkgJson.data || []
        const candidates = candJson.data || []

        let completed = 0
        let inProgress = 0

        candidates.forEach((c: any) => {
          const status = c.candidate_sessions?.[0]?.status
          if (status === 'completed') completed++
          if (status === 'in_progress') inProgress++
        })

        setStats({
          totalPackages: packages.length,
          totalCandidates: candidates.length,
          completedTests: completed,
          inProgressTests: inProgress,
        })
      } catch (e) {
        console.error('Gagal memuat statistik dashboard:', e)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  const statCards = [
    {
      title: 'Total Paket Tes',
      value: `${stats.totalPackages} Modul`,
      desc: 'Aktif digunakan untuk asesmen',
      icon: BookOpen,
      color: 'bg-blue-500/10 text-blue-600',
    },
    {
      title: 'Kandidat Terdaftar',
      value: `${stats.totalCandidates} Orang`,
      desc: 'Total pelamar masuk ke sistem',
      icon: Users,
      color: 'bg-purple-500/10 text-purple-600',
    },
    {
      title: 'Tes Selesai',
      value: `${stats.completedTests} Selesai`,
      desc: 'Hasil asesmen siap direview',
      icon: CheckCircle,
      color: 'bg-emerald-500/10 text-emerald-600',
    },
    {
      title: 'Sedang Berlangsung',
      value: `${stats.inProgressTests} Kandidat`,
      desc: 'Sesi ujian sedang dikerjakan',
      icon: Clock,
      color: 'bg-amber-500/10 text-amber-600',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header Dashboard */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Dashboard Overview
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Ringkasan aktivitas rekrutmen dan status pengerjaan asesmen kandidat.
        </p>
      </div>

      {/* Grid Statistik */}
      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-400 gap-2 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          <span>Memuat metrik dashboard...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((item, idx) => {
            const Icon = item.icon
            return (
              <div
                key={idx}
                className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {item.title}
                  </span>
                  <div className={`p-2.5 rounded-xl ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  {item.value}
                </div>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Quick Action Banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-2xl p-6 text-white shadow-md shadow-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Kelola Bank Soal Asesmen</h2>
          <p className="text-sm text-indigo-100 mt-1">
            Konfigurasi modul tes kepribadian (DISC), kognitif (TPA), dan logika teknis.
          </p>
        </div>
        <Link
          href="/bank-soal"
          className="bg-white text-indigo-600 hover:bg-indigo-50 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap shadow-sm"
        >
          Buka Bank Soal &rarr;
        </Link>
      </div>
    </div>
  )
}
