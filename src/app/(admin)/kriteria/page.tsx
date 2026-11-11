// src/app/(admin)/kriteria/page.tsx
'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  SlidersHorizontal,
  Check,
  AlertCircle,
  RotateCcw,
  Save,
  Trophy,
  Brain,
  ShieldAlert,
  ShieldCheck,
  Layers,
  HelpCircle,
  Loader2,
  Sparkles,
  EqualNot,
  ArrowRight,
  Award,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SPKWeightsConfig, SPKThresholdsConfig } from '@/lib/spk-helper'

export default function KriteriaBobotPage() {
  const [packages, setPackages] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [savedSuccess, setSavedSuccess] = useState(false)

  // State bobot paket tes: { [packageId]: number }
  const [packageWeights, setPackageWeights] = useState<{ [id: string]: number }>({})

  // State ambang batas kelulusan / passing grade
  const [thresholds, setThresholds] = useState<SPKThresholdsConfig>({
    recommended: 80,
    considered: 65,
  })

  // Muat daftar paket tes dari database
  useEffect(() => {
    async function loadPackages() {
      try {
        const res = await fetch('/api/packages')
        const json = await res.json()
        if (json.success && json.data) {
          const pkgs: any[] = json.data
          setPackages(pkgs)

          // Cek apakah ada bobot tersimpan di localStorage
          const savedConfig = localStorage.getItem('spk_packages_config')
          if (savedConfig) {
            try {
              const parsed: SPKWeightsConfig = JSON.parse(savedConfig)
              if (parsed.packages && Object.keys(parsed.packages).length > 0) {
                setPackageWeights(parsed.packages)
                if (parsed.thresholds) {
                  setThresholds({
                    recommended: parsed.thresholds.recommended ?? 80,
                    considered: parsed.thresholds.considered ?? 65,
                  })
                }
                setLoading(false)
                return
              }
            } catch (e) {
              console.error('Error parsing saved SPK config:', e)
            }
          }

          // Default initial weights: Bagi rata 100% ke semua modul paket tes
          if (pkgs.length > 0) {
            const initialMap: { [id: string]: number } = {}
            const baseWeight = Math.floor(100 / pkgs.length)
            const remainder = 100 - baseWeight * pkgs.length

            pkgs.forEach((pkg, idx) => {
              initialMap[pkg.id] = baseWeight + (idx === 0 ? remainder : 0)
            })

            setPackageWeights(initialMap)
          }
        }
      } catch (err) {
        console.error('Gagal memuat paket tes:', err)
      } finally {
        setLoading(false)
      }
    }

    loadPackages()
  }, [])

  // Hitung total akumulasi bobot paket tes
  const totalWeight = Object.values(packageWeights).reduce((a, b) => a + Number(b || 0), 0)
  const isWeightValid = totalWeight === 100
  const isThresholdValid = thresholds.recommended > thresholds.considered && thresholds.considered >= 0

  // Handle ubah bobot per paket
  const handlePackageWeightChange = (id: string, val: number) => {
    setPackageWeights((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(100, val)),
    }))
    setSavedSuccess(false)
  }

  // Handle bagi rata otomatis 100% ke semua paket
  const handleAutoBalance = () => {
    if (packages.length === 0) return
    const base = Math.floor(100 / packages.length)
    const remainder = 100 - base * packages.length

    const newMap: { [id: string]: number } = {}
    packages.forEach((pkg, idx) => {
      newMap[pkg.id] = base + (idx === 0 ? remainder : 0)
    })

    setPackageWeights(newMap)
    setSavedSuccess(false)
  }

  // Simpan konfigurasi bobot & threshold
  const handleSave = () => {
    if (!isWeightValid || !isThresholdValid) return

    const config: SPKWeightsConfig = {
      packages: packageWeights,
      thresholds: {
        recommended: Number(thresholds.recommended),
        considered: Number(thresholds.considered),
      },
    }

    localStorage.setItem('spk_packages_config', JSON.stringify(config))
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 4000)
  }

  return (
    <div className="space-y-8">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
              Konfigurasi Parameter SPK
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Kriteria, Bobot & Passing Grade
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Atur bobot persentase modul tes dan tentukan batas nilai kelulusan (threshold) rekomendasi kandidat.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoBalance}
            className="rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <EqualNot className="w-3.5 h-3.5 text-slate-500" />
            <span>Bagi Rata Bobot</span>
          </Button>

          <Button
            onClick={handleSave}
            disabled={!isWeightValid || !isThresholdValid}
            className={`rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
              savedSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
            }`}
          >
            {savedSuccess ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Tersimpan!</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Konfigurasi</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Memuat kriteria modul tes dari database...</p>
        </div>
      ) : (
        <>
          {/* Progress Bar Akumulasi Total Bobot */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                  Total Akumulasi Bobot Kriteria
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isWeightValid
                    ? 'Persentase total pas 100%. Sistem siap melakukan kalkulasi perankingan.'
                    : `Persentase saat ini ${totalWeight}%. Harus tepat 100% (selisih ${100 - totalWeight}%).`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-sm font-extrabold px-3 py-1 rounded-xl border ${
                    isWeightValid
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {totalWeight}% / 100%
                </span>
              </div>
            </div>

            {/* Bar Visualizer */}
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
              {packages.map((pkg, idx) => {
                const w = packageWeights[pkg.id] || 0
                const colors = [
                  'bg-indigo-600',
                  'bg-purple-600',
                  'bg-blue-600',
                  'bg-cyan-600',
                  'bg-violet-600',
                ]
                const color = colors[idx % colors.length]

                return (
                  <div
                    key={pkg.id}
                    className={`h-full transition-all duration-300 ${color}`}
                    style={{ width: `${w}%` }}
                    title={`${pkg.title}: ${w}%`}
                  />
                )
              })}
            </div>
          </div>

          {/* Grid Kartu Pengaturan Kriteria per Modul Tes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {packages.map((pkg, idx) => {
              const currentWeight = packageWeights[pkg.id] ?? 0
              const isDISC = pkg.category === 'Kepribadian'

              return (
                <div
                  key={pkg.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between space-y-4 hover:border-slate-300 transition-colors"
                >
                  <div>
                    {/* Header Kartu */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center border border-indigo-200">
                          C{idx + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{pkg.title}</span>
                      </div>

                      {/* Sifat Kriteria */}
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        Sifat: BENEFIT
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed min-h-[2.5rem]">
                      {pkg.description || 'Modul asesmen evaluasi kompetensi kandidat.'}
                    </p>

                    {/* Penjelasan Formula */}
                    <div className="mt-3 bg-slate-50 border border-slate-100 rounded-xl p-3 text-[11px] text-slate-600 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Kategori:</span>
                        <span className="font-semibold text-slate-700">{pkg.category}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Metode Pengukuran:</span>
                        <span className="font-semibold text-slate-700">
                          {isDISC ? 'Job-Role Match (D/I/S/C)' : 'Akurasi Jawaban (0–100%)'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Jumlah Soal / Durasi:</span>
                        <span className="font-semibold text-slate-700">
                          {pkg.question_count} Soal • {pkg.duration_minutes} Menit
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Input Bobot */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-4">
                      <Label
                        htmlFor={`weight-${pkg.id}`}
                        className="text-xs font-bold text-slate-800"
                      >
                        Bobot Persentase:
                      </Label>
                      <div className="flex items-center gap-2 w-32">
                        <Input
                          id={`weight-${pkg.id}`}
                          type="number"
                          min={0}
                          max={100}
                          value={currentWeight}
                          onChange={(e) =>
                            handlePackageWeightChange(pkg.id, Number(e.target.value))
                          }
                          className="rounded-xl text-center font-bold text-sm h-9"
                        />
                        <span className="text-xs font-bold text-slate-500">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* KARTU PENGATURAN AMBANG BATAS (THRESHOLD / PASSING GRADE) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  Standar Kelulusan & Ambang Batas Rekomendasi (Passing Grade)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tentukan batas minimum nilai preferensi akhir SPK (Vi) untuk mengelompokkan rekomendasi pelamar.
                </p>
              </div>
              {!isThresholdValid && (
                <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                  ⚠️ Batas Prioritas harus lebih besar dari Dipertimbangkan
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Threshold 1: Prioritas Wawancara / Disarankan */}
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Prioritas Wawancara (Disarankan)
                  </span>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                    Lolos
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Kandidat dengan skor akhir SPK di atas ambang ini dinyatakan sangat direkomendasikan.
                </p>
                <div className="flex items-center justify-between pt-1">
                  <Label htmlFor="th-rec" className="text-xs font-bold text-slate-700">
                    Nilai Minimal (Vi):
                  </Label>
                  <div className="flex items-center gap-1.5 w-24">
                    <Input
                      id="th-rec"
                      type="number"
                      min={0}
                      max={100}
                      value={thresholds.recommended}
                      onChange={(e) =>
                        setThresholds({
                          ...thresholds,
                          recommended: Number(e.target.value),
                        })
                      }
                      className="rounded-xl text-center font-bold text-sm h-9 bg-white border-emerald-300"
                    />
                    <span className="text-xs font-bold text-slate-500">%</span>
                  </div>
                </div>
              </div>

              {/* Threshold 2: Dipertimbangkan */}
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-blue-600" />
                    Dipertimbangkan (Cadangan)
                  </span>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-blue-100 text-blue-800 rounded">
                    Review
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Kandidat memenuhi syarat dasar namun membutuhkan pertimbangan khusus dari user.
                </p>
                <div className="flex items-center justify-between pt-1">
                  <Label htmlFor="th-con" className="text-xs font-bold text-slate-700">
                    Nilai Minimal (Vi):
                  </Label>
                  <div className="flex items-center gap-1.5 w-24">
                    <Input
                      id="th-con"
                      type="number"
                      min={0}
                      max={100}
                      value={thresholds.considered}
                      onChange={(e) =>
                        setThresholds({
                          ...thresholds,
                          considered: Number(e.target.value),
                        })
                      }
                      className="rounded-xl text-center font-bold text-sm h-9 bg-white border-blue-300"
                    />
                    <span className="text-xs font-bold text-slate-500">%</span>
                  </div>
                </div>
              </div>

              {/* Threshold 3: Tidak Disarankan */}
              <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    Tidak Disarankan
                  </span>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-rose-100 text-rose-800 rounded">
                    Gagal
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Kandidat dengan skor di bawah ambang {thresholds.considered}%.
                </p>
                <div className="pt-2">
                  <span className="text-xs font-semibold text-rose-700 bg-rose-100/80 px-2.5 py-1 rounded-lg block text-center">
                    Skor Akhir &lt; {thresholds.considered}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Banner Informasi Sistem Anti-Cheat Lockout */}
          <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-5 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900">
                Integritas Anti-Cheat: Sistem 3-Strike Auto-Lockout
              </h4>
              <p className="text-[11px] text-amber-700 mt-0.5 leading-relaxed">
                Integritas tidak lagi dijadikan persentase bobot SPK. Sebagai gantinya, sistem ujian menerapkan aturan batas toleransi: 
                kandidat yang terdeteksi berpindah tab sebanyak <strong>3 kali</strong> akan langsung <strong>dikunci dan diselesaikan secara paksa</strong> serta otomatis ditandai sebagai <strong>Tidak Disarankan (Diskualifikasi)</strong> tanpa memandang nilai tesnya.
              </p>
            </div>
          </div>

          {/* Banner Menuju Halaman Perankingan */}
          <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-indigo-950/20">
            <div>
              <h3 className="font-bold text-base">Ingin Melihat Dampak Bobot & Passing Grade?</h3>
              <p className="text-xs text-indigo-200 mt-1">
                Kunjungi halaman Peringkat SPK untuk melihat podium Top 3 dan tabel status rekomendasi kandidat berdasarkan aturan ini.
              </p>
            </div>
            <Link href="/ranking">
              <Button className="bg-white hover:bg-slate-100 text-indigo-950 font-bold text-xs rounded-xl px-4 py-2 flex items-center gap-2 shrink-0">
                <span>Buka Leaderboard SPK</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
