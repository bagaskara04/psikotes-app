'use client'

import React, { useState } from 'react'
import { Plus } from 'lucide-react'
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

interface ModalCreatePackageProps {
  onSuccess?: () => void
}

export function ModalCreatePackage({ onSuccess }: ModalCreatePackageProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    category: 'Kepribadian',
    description: '',
    duration_minutes: 30,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch('/api/packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const result = await res.json()
      if (result.success) {
        setOpen(false)
        setFormData({
          title: '',
          category: 'Kepribadian',
          description: '',
          duration_minutes: 30,
        })
        if (onSuccess) onSuccess()
      } else {
        alert(result.error || 'Gagal menambahkan paket')
      }
    } catch (err: any) {
      alert('Terjadi kesalahan: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl px-4 py-2 flex items-center gap-2 shadow-sm shadow-indigo-600/20">
          <Plus className="w-4 h-4" />
          <span>Buat Paket Tes Baru</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md bg-white rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900">
            Buat Paket Tes Baru
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Tambahkan modul asesmen baru untuk tes awal pelamar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Judul Paket */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-semibold text-slate-700">
              Nama Paket Tes
            </Label>
            <Input
              id="title"
              placeholder="Contoh: Tes Penalaran Logika"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="rounded-xl text-sm"
            />
          </div>

          {/* Kategori */}
          <div className="space-y-1.5">
            <Label htmlFor="category" className="text-xs font-semibold text-slate-700">
              Kategori Tes
            </Label>
            <select
              id="category"
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <option value="Kepribadian">Kepribadian</option>
              <option value="Kognitif">Kognitif</option>
              <option value="Technical">Technical</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          {/* Durasi */}
          <div className="space-y-1.5">
            <Label htmlFor="duration" className="text-xs font-semibold text-slate-700">
              Durasi Pengerjaan (Menit)
            </Label>
            <Input
              id="duration"
              type="number"
              min={5}
              max={180}
              required
              value={formData.duration_minutes}
              onChange={(e) =>
                setFormData({ ...formData, duration_minutes: Number(e.target.value) })
              }
              className="rounded-xl text-sm"
            />
          </div>

          {/* Deskripsi */}
          <div className="space-y-1.5">
            <Label htmlFor="desc" className="text-xs font-semibold text-slate-700">
              Deskripsi Singkat
            </Label>
            <textarea
              id="desc"
              rows={3}
              placeholder="Deskripsi kompetensi yang diukur..."
              className="w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="rounded-xl text-sm"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm"
            >
              {loading ? 'Menyimpan...' : 'Simpan Paket'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
