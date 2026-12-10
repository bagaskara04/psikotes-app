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
  Briefcase,
  Plus,
  Trash2,
  Globe
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SPKWeightsConfig, SPKThresholdsConfig, PositionSPKPreset, AllPositionPresets } from '@/lib/spk-helper'
import { useSiteDialog } from '@/components/providers/site-dialog-provider'

export default function KriteriaBobotPage() {
  const { showAlert, showConfirm } = useSiteDialog()
  const [packages, setPackages] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [savedSuccess, setSavedSuccess] = useState(false)

  // posisi aktif yang sedang diedit
  const [activePresetKey, setActivePresetKey] = useState<string>('global')

  // Input untuk membuat preset prosisi baru
  const [newPositionName, setNewPositionName] = useState('')
  const [showAddInput, setShowAddInput] = useState(false)

  // master state seluruh preset posisi
  const [presets, setPresets] = useState<AllPositionPresets>({
    default: {
      position: 'default',
      packages: {},
      thresholds: { recommended: 70, considered: 50 },
    },
    positions: {},
  })

  // State yang sedang diedit
  const [currentWeights, setCurrentWeights] = useState<{ [id: string]: number }>({})
  const [currentThresholds, setCurrentThresholds] = useState<SPKThresholdsConfig>({
    recommended: 70,
    considered: 50,
  })

  // Muat daftar paket tes dan pelamar dari database
  useEffect(() => {
    async function initData() {
      try {
        const [pkgRes, candRes] = await Promise.all([
          fetch('/api/packages'),
          fetch('/api/candidates')
        ])
        const pkgJson = await pkgRes.json()
        const candJson = await candRes.json()

        const pkgs: any[] = pkgJson.success && pkgJson.data ? pkgJson.data : []
        const cands: any[] = candJson.success && candJson.date ? candJson.data : []

        setPackages(pkgs)

        // buat bobot default 
        const defaultInitialMap: { [id: string]: number } = {}
        if (pkgs.length > 0) {
          const base = Math.floor(100 / pkgs.length)
          const reminder = 100 - base * pkgs.length
          pkgs.forEach((p, idx) => {
            defaultInitialMap[p.id] = base + (idx === 0 ? reminder : 0)
          })
        }
        // ambil daftar posisi
        const existingPositions = Array.from(
          new Set(cands.map((c: any) => c.target_position).filter(Boolean))
        ) as string[]

        // cek data preset tersimpan
        const savedPresets = localStorage.getItem('spk_position_presets')
        if (savedPresets) {
          try {
            const parsed: AllPositionPresets = JSON.parse(savedPresets)
            setPresets(parsed)
            setCurrentWeights(parsed.default.packages || defaultInitialMap)
            setCurrentThresholds(parsed.default.thresholds || { recommended: 70, considered: 50 })
            setLoading(false)
            return
          } catch (e) {
            console.error('Error parsing saved presents:', e)
          }
        }
        // jika belum ada presets
        const initialPositionsMap: { [key: string]: PositionSPKPreset } = {}
        existingPositions.forEach((pos) => {
          initialPositionsMap[pos] = {
            position: pos,
            packages: { ...defaultInitialMap },
            thresholds: { recommended: 70, considered: 50 }
          }
        })

        const initialAll: AllPositionPresets = {
          default: {
            position: 'default',
            packages: defaultInitialMap,
            thresholds: { recommended: 70, considered: 50 },
          },
          positions: initialPositionsMap,
        }

        setPresets(initialAll)
        setCurrentWeights(defaultInitialMap)
        setCurrentThresholds({ recommended: 70, considered: 50 })
      } catch (err) {
        console.error('Gagal memuat paket tes:', err)
      } finally {
        setLoading(false)
      }
    }

    initData()
  }, [])
  // Beralih preset
  const switchPreset = (key: string) => {
    setActivePresetKey(key)
    setSavedSuccess(false)

    if (key === 'global') {
      setCurrentWeights(presets.default.packages || {})
      setCurrentThresholds(presets.default.thresholds || { recommended: 70, considered: 50 })
    } else if (presets.positions[key]) {
      setCurrentWeights(presets.positions[key].packages || presets.default.packages || {})
      setCurrentThresholds(presets.positions[key].thresholds || presets.default.thresholds || { recommended: 70, considered: 50 })
    }
  }

  // Hitung total akumulasi bobot paket tes
  const totalWeight = Object.values(currentWeights).reduce((a, b) => a + Number(b || 0), 0)
  const isWeightValid = totalWeight === 100
  const isThresholdValid = currentThresholds.recommended > currentThresholds.considered && currentThresholds.considered >= 0

  // Handle ubah bobot per paket
  const handleWeightChange = (pkgId: string, val: number) => {
    setCurrentWeights((prev) => ({
      ...prev,
      [pkgId]: Math.max(0, Math.min(100, val)),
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

    setCurrentWeights(newMap)
    setSavedSuccess(false)
  }

  // tambah preset posisi baru
  const handleAddPositionPreset = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newPositionName.trim()
    if (!trimmed) return

    if (presets.positions[trimmed]) {
      void showAlert(`Preset untuk posisi "${trimmed}" sudah ada.`)
      return
    }

    const updatedPositions = {
      ...presets.positions,
      [trimmed]: {
        position: trimmed,
        packages: { ...currentWeights },
        thresholds: { ...currentThresholds },
      },
    }

    const updatedAll: AllPositionPresets = {
      ...presets,
      positions: updatedPositions,
    }

    setPresets(updatedAll)
    localStorage.setItem('spk_position_presets', JSON.stringify(updatedAll))
    setActivePresetKey(trimmed)
    setNewPositionName('')
    setShowAddInput(false)
    setSavedSuccess(true)
  }

  const handleDeletePositionPreset = async (key: string) => {
    if (!(await showConfirm(`Hapus stadar khusus untuk posisi "${key}" dan kembali ke Standar Global?`))) return

    const updatedPositions = { ...presets.positions }
    delete updatedPositions[key]

    const updatedAll: AllPositionPresets = {
      ...presets,
      positions: updatedPositions,
    }

    setPresets(updatedAll)
    localStorage.setItem('spk_position_presets', JSON.stringify(updatedAll))
    switchPreset('global')
  }



  // Simpan konfigurasi bobot & threshold
  const handleSave = () => {
    if (!isWeightValid || !isThresholdValid) return

    let updatedAll: AllPositionPresets

    if (activePresetKey === 'global') {
      updatedAll = {
        ...presets,
        default: {
          position: 'default',
          packages: currentWeights,
          thresholds: currentThresholds,
          updatedAt: new Date().toISOString(),
        },
      }

      // simpan juga ke spk_packages_config
      localStorage.setItem(
        'spk_packages_config',
        JSON.stringify({
          packages: currentWeights,
          thresholds: currentThresholds,
        })
      )
    } else {
      updatedAll = {
        ...presets,
        positions: {
          ...presets.positions,
          [activePresetKey]: {
            position: activePresetKey,
            packages: currentWeights,
            thresholds: currentThresholds,
            updatedAt: new Date().toISOString(),
          },
        },
      }
    }

    setPresets(updatedAll)
    localStorage.setItem('spk_position_presets', JSON.stringify(updatedAll))
    setSavedSuccess(true)
  }

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[400px] gap-3 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-xs font-medium">Memuat konfigurasi kriteria SPK...</p>
      </div>
    )
  }

  const isGlobal = activePresetKey === 'global'
  const positionKeys = Object.keys(presets.positions || {})

  return (
    <div className="p-6 sm:p-10 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <SlidersHorizontal className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Kriteria & Bobot SPK per Posisi
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Atur bobot modul psikotes dan ambang kelulusan (*passing grade*) yang disesuaikan untuk masing-masing posisi pekerjaan.
          </p>
        </div>
        <Link href="/ranking">
          <Button
            variant="outline"
            className="rounded-xl text-xs font-bold flex items-center gap-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
          >
            <Trophy className="w-4 h-4 text-indigo-600" />
            <span>Lihat Hasil di Peringkat &rarr;</span>
          </Button>
        </Link>
      </div>
      {/* Alert Sukses */}
      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Standar SPK untuk <strong>{isGlobal ? 'Standar Global (Default)' : activePresetKey}</strong> berhasil disimpan dan aktif di halaman peringkat!
            </span>
          </div>
          <Button
            size="sm"
            onClick={() => setSavedSuccess(false)}
            variant="ghost"
            className="text-emerald-700 hover:bg-emerald-100/60 text-xs h-7 px-2 rounded-lg"
          >
            Tutup
          </Button>
        </div>
      )}
      {/* TAB PILIHAN POSISI JABATAN */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            Pilih Target Posisi Jabatan:
          </span>
          {!showAddInput ? (
            <button
              onClick={() => setShowAddInput(true)}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Standar Posisi Baru</span>
            </button>
          ) : (
            <form onSubmit={handleAddPositionPreset} className="flex items-center gap-2">
              <Input
                type="text"
                placeholder="Nama posisi (misal: UI Designer)"
                value={newPositionName}
                onChange={(e) => setNewPositionName(e.target.value)}
                autoFocus
                className="h-8 text-xs rounded-xl w-52"
              />
              <Button type="submit" size="sm" className="h-8 text-xs bg-indigo-600 rounded-xl">
                Tambah
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setShowAddInput(false)}
                className="h-8 text-xs rounded-xl"
              >
                Batal
              </Button>
            </form>
          )}
        </div>
        {/* Daftar Pill Posisi */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {/* Tab Standar Global */}
          <button
            onClick={() => switchPreset('global')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all ${isGlobal
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-2 ring-indigo-600/20'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Standar Global (Default)</span>
          </button>
          {/* Tab Posisi-Posisi Spesifik */}
          {positionKeys.map((posKey) => {
            const isActive = activePresetKey === posKey
            return (
              <div key={posKey} className="relative group shrink-0">
                <button
                  onClick={() => switchPreset(posKey)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all ${isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-2 ring-indigo-600/20'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                    }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{posKey}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    Khusus
                  </span>
                </button>
              </div>
            )
          })}
        </div>
        {/* Keterangan Posisi Aktif */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <p className="text-slate-500">
            Sedang mengedit:{' '}
            <strong className="text-slate-900">
              {isGlobal ? 'Standar Global (Berlaku jika posisi belum memiliki preset)' : `Posisi: ${activePresetKey}`}
            </strong>
          </p>
          {!isGlobal && (
            <button
              onClick={() => handleDeletePositionPreset(activePresetKey)}
              className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 text-[11px]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Preset Posisi Ini</span>
            </button>
          )}
        </div>
      </div>
      {/* FORM PENGATURAN BOBOT PAKET TES */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              Bobot Modul Tes untuk Posisi Ini
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tentukan porsi pengaruh masing-masing modul tes terhadap penilaian akhir SPK ($V_i$). Total bobot harus tepat 100%.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAutoBalance}
              className="rounded-xl text-xs font-semibold text-slate-700 border-slate-200 hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Bagi Rata (100%)</span>
            </Button>
            {/* Indikator Total Bobot */}
            <div
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${isWeightValid
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
            >
              <span>Total: {totalWeight}%</span>
              {isWeightValid ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
              )}
            </div>
          </div>
        </div>
        {/* Grid Kartu Paket Tes */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.map((pkg) => {
            const weightVal = currentWeights[pkg.id] ?? 0
            const isPersonality = pkg.category === 'Kepribadian'
            return (
              <div
                key={pkg.id}
                className="p-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-indigo-200 hover:shadow-xs transition-all space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${isPersonality
                        ? 'bg-purple-100 text-purple-800'
                        : pkg.category === 'Technical'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-indigo-100 text-indigo-800'
                        }`}
                    >
                      {pkg.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {pkg.question_count || 0} Soal
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm leading-snug">{pkg.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{pkg.description}</p>
                </div>
                <div className="pt-3 border-t border-slate-200/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="text-xs font-bold text-slate-700">Bobot Modul:</Label>
                    <span className="text-sm font-extrabold text-indigo-600">{weightVal}%</span>
                  </div>
                  {/* Range Slider */}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={weightVal}
                    onChange={(e) => handleWeightChange(pkg.id, Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {/* FORM AMBANG BATAS KELULUSAN (PASSING GRADE) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            Standar Kelulusan & Ambang Batas Rekomendasi (Passing Grade)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tentukan batas minimum nilai preferensi akhir SPK ($V_i$) khusus untuk pelamar posisi <strong>{isGlobal ? 'Standar Global' : activePresetKey}</strong>.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card Prioritas Wawancara */}
          <div className="p-5 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Prioritas Wawancara
              </span>
              <span className="text-[10px] font-black text-emerald-700 bg-emerald-200/80 px-2 py-0.5 rounded">
                LOLOS
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Kandidat dengan skor akhir SPK di atas ambang ini dinyatakan sangat direkomendasikan.
            </p>
            <div className="pt-2 flex items-center gap-2">
              <Label className="text-xs font-semibold text-slate-700 shrink-0">Nilai Minimal ($V_i$):</Label>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={currentThresholds.recommended}
                  onChange={(e) =>
                    setCurrentThresholds({
                      ...currentThresholds,
                      recommended: Number(e.target.value),
                    })
                  }
                  className="h-8 w-20 text-xs font-bold rounded-xl border-emerald-300 text-center"
                />
                <span className="text-xs font-bold text-slate-600">%</span>
              </div>
            </div>
          </div>
          {/* Card Dipertimbangkan */}
          <div className="p-5 rounded-2xl border-2 border-blue-200 bg-blue-50/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                Dipertimbangkan
              </span>
              <span className="text-[10px] font-black text-blue-700 bg-blue-200/80 px-2 py-0.5 rounded">
                REVIEW
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Kandidat memenuhi syarat dasar namun membutuhkan pertimbangan khusus dari tim user.
            </p>
            <div className="pt-2 flex items-center gap-2">
              <Label className="text-xs font-semibold text-slate-700 shrink-0">Nilai Minimal ($V_i$):</Label>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={currentThresholds.considered}
                  onChange={(e) =>
                    setCurrentThresholds({
                      ...currentThresholds,
                      considered: Number(e.target.value),
                    })
                  }
                  className="h-8 w-20 text-xs font-bold rounded-xl border-blue-300 text-center"
                />
                <span className="text-xs font-bold text-slate-600">%</span>
              </div>
            </div>
          </div>
          {/* Card Tidak Disarankan */}
          <div className="p-5 rounded-2xl border-2 border-rose-200 bg-rose-50/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                Tidak Disarankan
              </span>
              <span className="text-[10px] font-black text-rose-700 bg-rose-200/80 px-2 py-0.5 rounded">
                GAGAL
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Kandidat dengan skor di bawah ambang {currentThresholds.considered}%.
            </p>
            <div className="pt-3 text-center">
              <span className="text-xs font-bold text-rose-700 bg-rose-100/70 px-3 py-1 rounded-xl">
                Skor Akhir &lt; {currentThresholds.considered}%
              </span>
            </div>
          </div>
        </div>
      </div>
      {/* FOOTER AKSI SIMPAN */}
      <div className="p-4 rounded-3xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-xs font-bold">
              Konfigurasi untuk {isGlobal ? 'Standar Global (Default)' : `Posisi: ${activePresetKey}`}
            </p>
            <p className="text-[11px] text-slate-400">
              {!isWeightValid
                ? 'Total bobot harus tepat 100% sebelum dapat disimpan.'
                : !isThresholdValid
                  ? 'Nilai Prioritas Wawancara harus lebih besar dari Dipertimbangkan.'
                  : 'Siap diterapkan secara otomatis ke tabel peringkat.'}
            </p>
          </div>
        </div>
        <Button
          onClick={handleSave}
          disabled={!isWeightValid || !isThresholdValid}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl px-6 py-2.5 h-auto flex items-center gap-2 shadow-lg shadow-indigo-600/30"
        >
          <Save className="w-4 h-4" />
          <span>Simpan Standar Posisi Ini</span>
        </Button>
      </div>
    </div>
  )

}
