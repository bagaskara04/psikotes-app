
'use client'

import React, { useEffect, useState } from 'react'
import {
  Users,
  BookOpen,
  CheckCircle,
  Clock,
  Loader2,
  TrendingUp,
  ClipboardList,
} from 'lucide-react'
import Link from 'next/link'

type Candidate = {
  created_at?: string
  candidate_sessions?: {
    status?: string
    completed_at?: string
    updated_at?: string
  }[]
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalPackages: 0,
    totalCandidates: 0,
    completedTests: 0,
    inProgressTests: 0,
  })

  const [trendData, setTrendData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Mengambil data dari API
  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [pkgRes, candRes] = await Promise.all([
          fetch('/api/packages'),
          fetch('/api/candidates'),
        ])

        if (!pkgRes.ok || !candRes.ok) {
          throw new Error('Gagal mengambil data API')
        }

        const pkgJson = await pkgRes.json()
        const candJson = await candRes.json()

        const packages = pkgJson.data || []
        const candidates: Candidate[] = candJson.data || []

        let completed = 0
        let inProgress = 0

        candidates.forEach((c) => {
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

        // Menghitung aktivitas 7 hari terakhir
        const dates = Array.from({ length: 7 }, (_, index) => {
          const date = new Date()
          date.setHours(0, 0, 0, 0)
          date.setDate(date.getDate() - (6 - index))
          return date
        })

        const trend = dates.map((date) => {
          const nextDate = new Date(date)
          nextDate.setDate(nextDate.getDate() + 1)

          const registered = candidates.filter((c) => {
            if (!c.created_at) return false

            const created = new Date(c.created_at)

            return created >= date && created < nextDate
          }).length

          const finished = candidates.filter((c) => {
            const session = c.candidate_sessions?.[0]

            if (session?.status !== 'completed') return false

            const completedDate = session.completed_at
              ? new Date(session.completed_at)
              : session.updated_at
                ? new Date(session.updated_at)
                : null

            return (
              completedDate !== null &&
              completedDate >= date &&
              completedDate < nextDate
            )
          }).length

          return {
            tanggal: date.toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
            }),
            terdaftar: registered,
            selesai: finished,
          }
        })

        setTrendData(trend)

      } catch (error) {
        console.error('Gagal memuat dashboard:', error)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  // Data kartu statistik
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

  // Data Donut Chart
  const notStarted = Math.max(
    0,
    stats.totalCandidates -
      stats.completedTests -
      stats.inProgressTests
  )

  const totalStatus =
    stats.completedTests +
    stats.inProgressTests +
    notStarted

  const completedPercent = totalStatus > 0
    ? (stats.completedTests / totalStatus) * 100
    : 0

  const progressPercent = totalStatus > 0
    ? (stats.inProgressTests / totalStatus) * 100
    : 0

  const donutGradient = totalStatus > 0
    ? `conic-gradient(
        #7c3aed 0% ${completedPercent}%,
        #3b82f6 ${completedPercent}% ${completedPercent + progressPercent}%,
        #cbd5e1 ${completedPercent + progressPercent}% 100%
      )`
    : '#e2e8f0'

  // Pengaturan Line Chart
  const chartWidth = 700
  const chartHeight = 280

  const chartLeft = 45
  const chartRight = 680
  const chartTop = 25
  const chartBottom = 220

  const maxValue = Math.max(
    4,
    ...trendData.map((d) =>
      Math.max(d.terdaftar, d.selesai)
    )
  )

  const getX = (index: number) =>
    chartLeft +
    (index * (chartRight - chartLeft)) / 6

  const getY = (value: number) =>
    chartBottom -
    (value / maxValue) * (chartBottom - chartTop)

  const registeredPoints = trendData
    .map((d, i) => `${getX(i)},${getY(d.terdaftar)}`)
    .join(' ')

  const completedPoints = trendData
    .map((d, i) => `${getX(i)},${getY(d.selesai)}`)
    .join(' ')

  return (
    <div className="space-y-8">

      {/* HEADER */}
      <div>
        <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
          Dashboard Overview
        </h1>

        <p className="text-sm text-slate-600 mt-1">
          Ringkasan aktivitas rekrutmen dan status pengerjaan asesmen kandidat.
        </p>
      </div>

      {/* STATISTIK */}
      {loading ? (
        <div className="py-12 flex justify-center items-center gap-2 text-slate-400">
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
        className="
          bg-white
          p-6
          rounded-2xl
          border border-slate-200
          shadow-sm

          cursor-pointer

          transition-all
          duration-300
          ease-in-out

          hover:bg-indigo-600
          hover:border-indigo-600
          hover:shadow-xl
          hover:shadow-indigo-500/20
          hover:-translate-y-1

          group
        "
      >
        {/* HEADER */}
        <div className="flex items-center justify-between mb-4">

          <span className="
            text-xs
            font-semibold
            text-slate-500
            uppercase
            tracking-wider
            transition-colors
            duration-300
            group-hover:text-indigo-100
          ">
            {item.title}
          </span>

          {/* ICON */}
          <div className={`
            p-2.5
            rounded-xl
            ${item.color}
            transition-all
            duration-300

            group-hover:bg-white/20
            group-hover:text-white
            group-hover:scale-110
          `}>
            <Icon className="w-5 h-5" />
          </div>

        </div>

        {/* VALUE */}
        <div className="
          text-2xl
          font-bold
          text-slate-900
          mb-1
          transition-colors
          duration-300
          group-hover:text-white
        ">
          {item.value}
        </div>

        {/* DESCRIPTION */}
        <p className="
          text-xs
          text-slate-500
          transition-colors
          duration-300
          group-hover:text-indigo-100
        ">
          {item.desc}
        </p>

      </div>
    )
  })}
</div>
      )}

      {/* BANNER BANK SOAL */}
      <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg shadow-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex p-3 bg-white/15 rounded-xl">
            <ClipboardList className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-lg font-bold">
              Kelola Bank Soal Asesmen
            </h2>

            <p className="text-sm text-indigo-100 mt-1">
              Konfigurasi modul tes kepribadian (DISC), kognitif (TPA),
              dan logika teknis.
            </p>
          </div>
        </div>

        <Link
          href="/bank-soal"
          className="bg-white text-indigo-600 hover:bg-indigo-50 font-semibold px-5 py-3 rounded-xl text-sm transition-colors whitespace-nowrap shadow-sm"
        >
          Buka Bank Soal →
        </Link>
      </div>

      {/* VISUALISASI DASHBOARD */}
      {!loading && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* 1. DONUT CHART */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 rounded-lg bg-violet-100 text-violet-600">
                <ClipboardList className="w-5 h-5" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Distribusi Status Tes
                </h2>

                <p className="text-xs text-slate-500">
                  Perbandingan status pengerjaan asesmen kandidat
                </p>
              </div>
            </div>

            {/* DONUT */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-5">

              <div
                className="w-52 h-52 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: donutGradient,
                }}
              >
                <div className="w-36 h-36 rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                  <span className="text-4xl font-bold text-slate-900">
                    {Math.round(completedPercent)}%
                  </span>

                  <span className="text-sm text-slate-500">
                    Tes Selesai
                  </span>
                </div>
              </div>

              {/* KETERANGAN DONUT */}
              <div className="w-full space-y-5">

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-violet-600" />

                    <span className="text-sm text-slate-600">
                      Selesai
                    </span>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-slate-900">
                      {stats.completedTests}
                    </p>
                    <p className="text-xs text-slate-400">
                      {totalStatus > 0
                        ? Math.round(completedPercent)
                        : 0}%
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-blue-500" />

                    <span className="text-sm text-slate-600">
                      Berlangsung
                    </span>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-slate-900">
                      {stats.inProgressTests}
                    </p>
                    <p className="text-xs text-slate-400">
                      {totalStatus > 0
                        ? Math.round(progressPercent)
                        : 0}%
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-slate-300" />

                    <span className="text-sm text-slate-600">
                      Belum Mulai
                    </span>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-slate-900">
                      {notStarted}
                    </p>
                    <p className="text-xs text-slate-400">
                      {totalStatus > 0
                        ? Math.round(
                            (notStarted / totalStatus) * 100
                          )
                        : 0}%
                    </p>
                  </div>
                </div>

              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 mt-2 flex justify-between">
              <span className="text-sm text-slate-500">
                Total Kandidat
              </span>

              <span className="font-bold text-slate-900">
                {stats.totalCandidates} Orang
              </span>
            </div>
          </div>

          {/* 2. LINE CHART */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                <TrendingUp className="w-5 h-5" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Tren Aktivitas Asesmen
                </h2>

                <p className="text-xs text-slate-500">
                  Perkembangan aktivitas dalam 7 hari terakhir
                </p>
              </div>
            </div>

            {/* GRAFIK SVG */}
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full min-w-[480px]"
                role="img"
                aria-label="Grafik tren pendaftaran kandidat dan tes selesai"
              >

                {/* GARIS GRID */}
                {Array.from(
                  { length: 5 },
                  (_, i) => {
                    const value = Math.round(
                      (maxValue * (4 - i)) / 4
                    )

                    const y = chartTop +
                      (i * (chartBottom - chartTop)) / 4

                    return (
                      <g key={i}>
                        <line
                          x1={chartLeft}
                          y1={y}
                          x2={chartRight}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                        />

                        <text
                          x="30"
                          y={y + 4}
                          textAnchor="end"
                          fill="#94a3b8"
                          fontSize="12"
                        >
                          {value}
                        </text>
                      </g>
                    )
                  }
                )}

                {/* GARIS KANDIDAT TERDAFTAR */}
                {trendData.length > 0 && (
                  <>
                    <polyline
                      points={registeredPoints}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {trendData.map((d, i) => (
                      <g key={`registered-${i}`}>
                        <circle
                          cx={getX(i)}
                          cy={getY(d.terdaftar)}
                          r="5"
                          fill="#3b82f6"
                          stroke="white"
                          strokeWidth="2"
                        >
                          <title>
                            {d.tanggal}: {d.terdaftar} kandidat terdaftar
                          </title>
                        </circle>
                      </g>
                    ))}
                  </>
                )}

                {/* GARIS TES SELESAI */}
                {trendData.length > 0 && (
                  <>
                    <polyline
                      points={completedPoints}
                      fill="none"
                      stroke="#7c3aed"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {trendData.map((d, i) => (
                      <g key={`completed-${i}`}>
                        <circle
                          cx={getX(i)}
                          cy={getY(d.selesai)}
                          r="5"
                          fill="#7c3aed"
                          stroke="white"
                          strokeWidth="2"
                        >
                          <title>
                            {d.tanggal}: {d.selesai} tes selesai
                          </title>
                        </circle>
                      </g>
                    ))}
                  </>
                )}

                {/* LABEL TANGGAL */}
                {trendData.map((d, i) => (
                  <text
                    key={`date-${i}`}
                    x={getX(i)}
                    y="250"
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="11"
                  >
                    {d.tanggal}
                  </text>
                ))}

                {/* GARIS DASAR */}
                <line
                  x1={chartLeft}
                  y1={chartBottom}
                  x2={chartRight}
                  y2={chartBottom}
                  stroke="#cbd5e1"
                />

              </svg>
            </div>

            {/* LEGEND */}
            <div className="flex justify-center flex-wrap gap-6 mt-4 pt-4 border-t border-slate-100">

              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-xs text-slate-600">
                  Kandidat Terdaftar
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-violet-600" />
                <span className="text-xs text-slate-600">
                  Tes Selesai
                </span>
              </div>

            </div>
          </div>

        </div>
      )}

    </div>
  )
}
