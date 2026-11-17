// src/app/(admin)/ranking/page.tsx
'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Trophy,
  Filter,
  Search,
  Loader2,
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react'
import {
  calculateCandidateSPKWithPackages,
  SPKResult,
  SPKWeightsConfig,
} from '@/lib/spk-helper'
import { ModalPsychogram } from '@/components/admin/modal-psychogram'
import { ModalReviewAnswers } from '@/components/admin/modal-review-answers'
import { Button } from '@/components/ui/button'

export default function RankingSPKPage() {
  const [candidates, setCandidates] = useState<any[]>([])
  const [packages, setPackages] = useState<any[]>([])
  const [rankedList, setRankedList] = useState<SPKResult[]>([])
  const [selectedPosition, setSelectedPosition] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  // State Bobot per Paket Soal Database (Murni 100% Bobot Paket)
  const [weightsConfig, setWeightsConfig] = useState<SPKWeightsConfig>({
    packages: {},
  })

  // 1. Muat paket tes dan kandidat
  const loadData = async () => {
    try {
      const [candRes, pkgRes] = await Promise.all([
        fetch('/api/candidates'),
        fetch('/api/packages'),
      ])

      const candJson = await candRes.json()
      const pkgJson = await pkgRes.json()

      const candData: any[] = candJson.success && candJson.data ? candJson.data : []
      const pkgData: any[] = pkgJson.success && pkgJson.data ? pkgJson.data : []

      setCandidates(candData)
      setPackages(pkgData)

      // Cek apakah ada bobot tersimpan di localStorage dari menu /kriteria
      const saved = localStorage.getItem('spk_packages_config')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (parsed.packages && Object.keys(parsed.packages).length > 0) {
            setWeightsConfig(parsed)
            return
          }
        } catch (e) {
          console.error('Error parsing SPK config:', e)
        }
      }

      // Default jika belum ada yang disimpan: bagi rata 100% ke semua paket tes
      if (pkgData.length > 0) {
        const initialMap: { [id: string]: number } = {}
        const base = Math.floor(100 / pkgData.length)
        const remainder = 100 - base * pkgData.length

        pkgData.forEach((p, idx) => {
          initialMap[p.id] = base + (idx === 0 ? remainder : 0)
        })

        setWeightsConfig({
          packages: initialMap,
        })
      }
    } catch (e) {
      console.error('Gagal memuat data SPK:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // 2. Kalkulasi Perankingan Real-time saat data, filter, atau bobot berubah
  useEffect(() => {
    if (packages.length === 0) return

    // Ambil kandidat yang sudah menyelesaikan minimal satu modul
    const completedCandidates = candidates.filter((c) =>
      (c.candidate_sessions || []).some((s: any) => s.status === 'completed')
    )

    // Jalankan algoritma SPK berbasis paket soal database
    let evaluated = completedCandidates.map((c) =>
      calculateCandidateSPKWithPackages(c, packages, weightsConfig)
    )

    // Filter berdasarkan Posisi
    if (selectedPosition !== 'all') {
      evaluated = evaluated.filter(
        (item) => item.targetPosition.toLowerCase() === selectedPosition.toLowerCase()
      )
    }

    // Filter berdasarkan Search
    if (searchQuery) {
      evaluated = evaluated.filter(
        (item) =>
          item.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.email.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Urutkan berdasarkan Skor Akhir SPK (Tertinggi -> Terendah)
    evaluated.sort((a, b) => b.finalScore - a.finalScore)

    // Berikan Ranking 1, 2, 3...
    evaluated.forEach((item, idx) => {
      item.rank = idx + 1
    })

    setRankedList(evaluated)
  }, [candidates, packages, weightsConfig, selectedPosition, searchQuery])

  // Ambil list unik target posisi untuk dropdown filter
  const positions = Array.from(
    new Set(candidates.map((c) => c.target_position).filter(Boolean))
  )

  // Top 3 Podium
  const top1 = rankedList[0]
  const top2 = rankedList[1]
  const top3 = rankedList[2]

  return (
    <div className="space-y-8">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
              Sistem Pendukung Keputusan (SAW)
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Peringkat Kandidat & Rekomendasi
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Hasil evaluasi multi-kriteria berbasis akumulasi bobot paket tes database.
          </p>
        </div>

        {/* Tombol Atur Bobot */}
        <Link href="/kriteria">
          <Button
            variant="outline"
            className="rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 border-slate-300 flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            <span>Konfigurasi Bobot SPK</span>
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Mengkalkulasi ranking SPK kandidat...</p>
        </div>
      ) : rankedList.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 text-sm">Belum Ada Kandidat yang Selesai</h3>
          <p className="text-xs text-slate-500 mt-1">
            Ranking akan otomatis muncul setelah ada pelamar yang menyelesaikan tes asesmen.
          </p>
        </div>
      ) : (
        <>
          {/* PODIUM TOP 3 KANDIDAT */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {/* Rank 2 (Perak) */}
            {top2 && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between order-2 md:order-1 relative overflow-hidden">
                <div className="z-10">
                  <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 font-extrabold text-sm flex items-center justify-center mb-3">
                    #2
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">{top2.fullName}</h3>
                  <p className="text-xs text-slate-500">{top2.targetPosition}</p>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-800">{top2.finalScore}%</span>
                    <span className="text-xs text-slate-400 font-medium">Skor SPK</span>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 mt-4 z-10">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border ${top2.recommendation.badgeClass}`}
                  >
                    {top2.recommendation.status}
                  </span>
                </div>
              </div>
            )}

            {/* Rank 1 (Emas - Highlight Utama) */}
            {top1 && (
              <div className="bg-gradient-to-b from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl shadow-indigo-950/20 flex flex-col justify-between order-1 md:order-2 border-2 border-amber-400/80 relative overflow-hidden transform md:-translate-y-2">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Trophy className="w-32 h-32" />
                </div>
                <div className="z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-black text-base flex items-center justify-center shadow-lg shadow-amber-400/40">
                      #1
                    </span>
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5" /> Peringkat Pertama
                    </span>
                  </div>
                  <h3 className="font-extrabold text-white text-lg leading-tight">
                    {top1.fullName}
                  </h3>
                  <p className="text-xs text-indigo-200 mt-0.5">{top1.targetPosition}</p>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-amber-400">{top1.finalScore}%</span>
                    <span className="text-xs text-slate-300 font-medium">Nilai Preferensi Vi</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 mt-4 z-10 flex items-center justify-between">
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950">
                    {top1.recommendation.status}
                  </span>
                  <span className="text-xs text-indigo-300">DISC: Tipe {top1.discDominant}</span>
                </div>
              </div>
            )}

            {/* Rank 3 (Perunggu) */}
            {top3 && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between order-3 relative overflow-hidden">
                <div className="z-10">
                  <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 font-extrabold text-sm flex items-center justify-center mb-3">
                    #3
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">{top3.fullName}</h3>
                  <p className="text-xs text-slate-500">{top3.targetPosition}</p>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-800">{top3.finalScore}%</span>
                    <span className="text-xs text-slate-400 font-medium">Skor SPK</span>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 mt-4 z-10">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border ${top3.recommendation.badgeClass}`}
                  >
                    {top3.recommendation.status}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* TABEL LENGKAP LEADERBOARD SPK */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <h2 className="font-bold text-slate-900 text-sm">
                Daftar Lengkap Skor Multi-Kriteria
              </h2>
              <div className="relative max-w-xs w-full">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama kandidat..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6 text-center w-16">Peringkat</th>
                    <th className="py-3.5 px-6">Kandidat</th>

                    {/* Kolom Dinamis Berdasarkan Paket Tes di Database */}
                    {packages.map((pkg) => {
                      const w = weightsConfig.packages[pkg.id] ?? 0
                      return (
                        <th key={pkg.id} className="py-3.5 px-6 text-center">
                          {pkg.title} ({w}%)
                        </th>
                      )
                    })}

                    {/* Kolom Status Integritas (Monitoring Saja, Bukan Bobot SPK) */}
                    <th className="py-3.5 px-6 text-center">
                      Status Anti-Cheat
                    </th>

                    <th className="py-3.5 px-6 text-center">Skor Akhir SPK</th>
                    <th className="py-3.5 px-6 text-center">Rekomendasi</th>
                    <th className="py-3.5 px-6 text-right">Rapor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {rankedList.map((item) => {
                    const originalCand = candidates.find((c) => c.id === item.candidateId)

                    return (
                      <tr key={item.candidateId} className="hover:bg-slate-50/60 transition-colors">
                        {/* Peringkat */}
                        <td className="py-4 px-6 text-center">
                          <span
                            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center font-bold text-xs ${
                              item.rank === 1
                                ? 'bg-amber-400 text-slate-950 font-black'
                                : item.rank === 2
                                ? 'bg-slate-200 text-slate-800'
                                : item.rank === 3
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            #{item.rank}
                          </span>
                        </td>

                        {/* Kandidat */}
                        <td className="py-4 px-6">
                          <p className="font-bold text-slate-900 text-sm">{item.fullName}</p>
                          <p className="text-[11px] text-slate-400">{item.targetPosition}</p>
                        </td>

                        {/* Nilai per Paket Tes */}
                        {item.packageScores.map((ps) => (
                          <td key={ps.packageId} className="py-4 px-6 text-center">
                            {ps.category === 'Kepribadian' ? (
                              <div>
                                <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-xs">
                                  Tipe {item.discDominant}
                                </span>
                                <span className="block text-[10px] text-slate-400 mt-0.5">
                                  Kecocokan: {ps.score} Poin
                                </span>
                              </div>
                            ) : (
                              <span className="font-bold text-slate-800">{ps.score}%</span>
                            )}
                          </td>
                        ))}

                        {/* Status Integritas (Anti-Cheat Log) */}
                        <td className="py-4 px-6 text-center">
                          <span
                            className={`font-semibold text-xs px-2.5 py-1 rounded-full border ${
                              item.tabSwitchCount >= 3
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : item.tabSwitchCount > 0
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {item.tabSwitchCount >= 3
                              ? '3/3 (Terkunci)'
                              : `${item.tabSwitchCount}/3 Toleransi`}
                          </span>
                        </td>

                        {/* Skor Akhir SPK */}
                        <td className="py-4 px-6 text-center">
                          <span className="text-base font-black text-indigo-600">
                            {item.finalScore}%
                          </span>
                        </td>

                        {/* Rekomendasi */}
                        <td className="py-4 px-6 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-bold border ${item.recommendation.badgeClass}`}
                          >
                            {item.recommendation.status}
                          </span>
                        </td>

                        {/* Tombol Rapor & Review Jawaban */}
                        <td className="py-4 px-6 text-right">
                          {originalCand && (
                            <div className="flex items-center justify-end gap-1.5">
                              <ModalReviewAnswers candidate={originalCand} />
                              <ModalPsychogram candidate={originalCand} />
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
