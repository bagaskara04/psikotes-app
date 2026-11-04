'use client'

import React, { useState } from 'react'
import { Pencil, Loader2 } from 'lucide-react'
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
import { TestPackageItem } from './test-card'

interface ModalEditPackageProps {
    packageData: TestPackageItem
    onSuccess?: () => void
}

export function ModalEditPackage({ packageData, onSuccess }: ModalEditPackageProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        title: packageData.title,
        category: packageData.category,
        description: packageData.description || '',
        duration_minutes: packageData.duration_minutes || 30,
        question_count: packageData.question_count || 0,
    })

    // Sinkronasi data saat modal dibuka
    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen)
        if (isOpen) {
            setFormData({
                title: packageData.title,
                category: packageData.category,
                description: packageData.description || '',
                duration_minutes: packageData.duration_minutes || 30,
                question_count: packageData.question_count || 0,
            })
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const res = await fetch(`/api/packages/${packageData.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            })

            const result = await res.json()
            if (result.success) {
                setOpen(false)
                if (onSuccess) onSuccess()
            } else {
                alert(result.error || 'Gagal memperbarui paket')
            }
        } catch (err: any) {
            alert('Terjadi kesalahan: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-xs font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border-slate-200 rounded-xl px-2.5 py-1.5 h-auto flex items-center gap-1.5 transition-colors" title="Edit Konfigurasi Paket">
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md bg-white rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-lg font-bold text-slate-900">
                        Edit Konfigurasi Paket Tes
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-500">
                        Ubah durasi pengerjaan, jumlah alokasi soal. atau rincian modul tes ini.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-2">
                    {/* Nama Paket Tes */}
                    <div className="space-y-1.5">
                        <Label htmlFor="edit-title" className="text-xs font-semibold text-slate-700">
                            Nama Paket Tes
                        </Label>
                        <Input
                            id="edit-title"
                            required
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="rounded-xl text-sm"
                        />
                    </div>

                    {/* Kategori Tes */}
                    <div className="space-y-1.5">
                        <Label htmlFor="edit-category" className="text-xs font-semibold text-slate-700">
                            Kategori Tes
                        </Label>
                        <select id="edit-category" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white text-slate-800 focus:outline-none focus:ring-indigo-500" value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                            <option value="Kepribadian">Kepribadian</option>
                            <option value="Kognitif">Kognitif</option>
                            <option value="Technical">Technical</option>
                            <option value="Lainnya">Lainnya</option>
                        </select>
                    </div>

                    {/* Grid Durasi dan Jumlah Soal */}
                    <div className="grid grid-cols-2 gap-3">
                        {/* Durasi */}
                        <div className="space-y-1.5">
                            <Label htmlFor="edit-duration" className="text-xs font-semibold text-slate-700">
                                Durasi (Menit)
                            </Label>
                            <Input
                                id="edit-duration"
                                type="number"
                                min={1}
                                max={300}
                                required
                                value={formData.duration_minutes}
                                onChange={(e) => setFormData({ ...formData, duration_minutes: Number(e.target.value) })
                                }
                                className="rounded-xl text-sm"
                            />
                        </div>

                        {/* Jumlah Soal */}
                        <div className="space-y-1.5">
                            <Label htmlFor="edit-count" className="text-xs font-semibold text-slate-700">
                                Jumlah Soal
                            </Label>
                            <Input
                                id="edit-count"
                                type="number"
                                min={0}
                                max={500}
                                required
                                value={formData.question_count}
                                onChange={(e) =>
                                    setFormData({ ...formData, question_count: Number(e.target.value) })
                                }
                                className="rounded-xl text-sm"
                            />
                        </div>
                    </div>

                    {/* Deskripsi */}
                    <div className="space-y-1.5">
                        <Label htmlFor="edit-desc" className="text-xs font-semibold text-slate-700">
                            Deskripsi Singkat
                        </Label>
                        <textarea
                            id="edit-desc"
                            rows={3}
                            placeholder="Deskripsi modul tes..."
                            className="w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:ring-indigo-500"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

                    <DialogFooter className="pt-2">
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
                            disabled={loading}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                                    <span>Menyimpan...</span>
                                </>
                            ) : (
                                'Simpan Perubahan'
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}