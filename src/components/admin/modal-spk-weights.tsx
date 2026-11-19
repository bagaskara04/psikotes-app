// src/components/admin/modal-spk-weights.tsx
'use client'

import React, { useState } from 'react'
import { Settings2, RotateCcw, Check, AlertCircle, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DEFAULT_SPK_WEIGHTS, SPKWeights } from '@/lib/spk-helper'

interface ModalSPKWeightsProps {
  weights: SPKWeights
  onSave: (newWeights: SPKWeights) => void
}

export function ModalSPKWeights({ weights, onSave }: ModalSPKWeightsProps) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<SPKWeights>(weights)

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen)
    if (isOpen) {
      setForm(weights)
    }
  }

  const total = Number(form.cognitive || 0) + Number(form.disc || 0) + Number(form.integrity || 0)
  const isValid = total === 100

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValid) return
    onSave(form)
    setOpen(false)
  }

  const applyPreset = (preset: SPKWeights) => {
    setForm(preset)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border-slate-200 flex items-center gap-1.5 shadow-xs"
        >
          <Settings2 className="w-3.5 h-3.5 text-indigo-600" />
          <span>Atur Bobot SPK</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md bg-white rounded-3xl p-6 sm:p-7">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center">
              <Settings2 className="w-4 h-4" />
            </span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Konfigurasi Bobot Kriteria
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Tentukan persentase bobot tiap kriteria sesuai prioritas penilaian perusahaan. Total persentase harus pas <strong>100%</strong>.
          </DialogDescription>
        </DialogHeader>

        {/* Pilihan Cepat (Presets) */}
        <div className="pt-2">
          <Label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-1.5">
            Pilihan Preset Cepat:
          </Label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset(DEFAULT_SPK_WEIGHTS)}
              className="px-2 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-400 bg-slate-50 text-[11px] font-semibold text-slate-700 text-center transition-colors"
            >
              Standar HR (40-35-25)
            </button>
            <button
              type="button"
              onClick={() => applyPreset({ cognitive: 60, disc: 20, integrity: 20 })}
              className="px-2 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-400 bg-slate-50 text-[11px] font-semibold text-slate-700 text-center transition-colors"
            >
              Fokus IT/Teknis (60-20-20)
            </button>
            <button
              type="button"
              onClick={() => applyPreset({ cognitive: 20, disc: 60, integrity: 20 })}
              className="px-2 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-400 bg-slate-50 text-[11px] font-semibold text-slate-700 text-center transition-colors"
            >
              Fokus Sales (20-60-20)
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-3">
          {/* 1. Bobot Kognitif */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <Label htmlFor="weight-cognitive" className="font-semibold text-slate-700">
                🧠 Kemampuan Kognitif & Logika (TPA)
              </Label>
              <span className="font-bold text-indigo-600">{form.cognitive}%</span>
            </div>
            <Input
              id="weight-cognitive"
              type="number"
              min={0}
              max={100}
              required
              value={form.cognitive}
              onChange={(e) =>
                setForm({ ...form, cognitive: Math.max(0, Math.min(100, Number(e.target.value))) })
              }
              className="rounded-xl text-sm"
            />
          </div>

          {/* 2. Bobot DISC */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <Label htmlFor="weight-disc" className="font-semibold text-slate-700">
                🎭 Kesesuaian Karakter (DISC)
              </Label>
              <span className="font-bold text-indigo-600">{form.disc}%</span>
            </div>
            <Input
              id="weight-disc"
              type="number"
              min={0}
              max={100}
              required
              value={form.disc}
              onChange={(e) =>
                setForm({ ...form, disc: Math.max(0, Math.min(100, Number(e.target.value))) })
              }
              className="rounded-xl text-sm"
            />
          </div>

          {/* 3. Bobot Integritas */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <Label htmlFor="weight-integrity" className="font-semibold text-slate-700">
                🛡️ Indeks Integritas (Anti-Cheat)
              </Label>
              <span className="font-bold text-indigo-600">{form.integrity}%</span>
            </div>
            <Input
              id="weight-integrity"
              type="number"
              min={0}
              max={100}
              required
              value={form.integrity}
              onChange={(e) =>
                setForm({ ...form, integrity: Math.max(0, Math.min(100, Number(e.target.value))) })
              }
              className="rounded-xl text-sm"
            />
          </div>

          {/* Indikator Total Validasi */}
          <div
            className={`p-3 rounded-xl border flex items-center justify-between text-xs font-semibold ${
              isValid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {isValid ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              )}
              <span>{isValid ? 'Total Bobot Valid (100%)' : 'Total harus pas 100%'}</span>
            </div>
            <span className="font-bold text-sm">{total}%</span>
          </div>

          <DialogFooter className="pt-2 flex items-center justify-between gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => applyPreset(DEFAULT_SPK_WEIGHTS)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Standar</span>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="rounded-xl text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={!isValid}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold"
              >
                Terapkan Bobot
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
