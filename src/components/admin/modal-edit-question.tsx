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

interface QuestionOption {
    id?: string
    option_label: string
    option_text: string
    score_weight: number
    disc_category?: string | null
}

interface QuestionItem {
    id: string
    question_order: number
    question_text: string
    question_type: string
    image_url?: string | null
    question_options: QuestionOption[]
}

interface ModalEditQuestionProps {
    question: QuestionItem
    onSuccess?: () => void
}

export function ModalEditQuestion({ question, onSuccess }: ModalEditQuestionProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const [questionText, setQuestionText] = useState(question.question_text)
    const [questionType, setQuestionType] = useState(question.question_type || 'multiple_choice')
    const [imageUrl, setImageUrl] = useState(question.image_url || '')
    const [correctOptionIdx, setCorrectOptionIdx] = useState(0)
    const [options, setOptions] = useState<QuestionOption[]>([])

    // inisialisasi data ketika modal dibuka
    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen)
        if (isOpen) {
            setQuestionText(question.question_text)
            setQuestionType(question.question_type || 'multiple_choice')
            setImageUrl(question.image_url || '')

            const opts = (question.question_options && question.question_options.length > 0)
                ? [...question.question_options].sort((a, b) =>
                    a.option_label.localeCompare(b.option_label)
                ) : [
                    { option_label: 'A', option_text: '', score_weight: 1, disc_category: 'D' },
                    { option_label: 'B', option_text: '', score_weight: 0, disc_category: 'I' },
                    { option_label: 'C', option_text: '', score_weight: 0, disc_category: 'S' },
                    { option_label: 'D', option_text: '', score_weight: 0, disc_category: 'C' },
                ]

            setOptions(opts)

            // cari index opsi dengan score_weight
            const correctIdx = opts.findIndex((o) => (o.score_weight || 0) > 0)
            setCorrectOptionIdx(correctIdx >= 0 ? correctIdx : 0)
        }
    }

    const handleOptionChange = (idx: number, field: keyof QuestionOption, value: any) => {
        setOptions((prev) => {
            const updated = [...prev]
            updated[idx] = {...updated[idx], [field]: value }
            return updated
        })
    }

    const handleSelectCorrectOption = (idx: number) => {
        setCorrectOptionIdx(idx)
        setOptions((prev) =>
            prev.map((opt, i) => ({
                ...opt,
                score_weight: i === idx ? 1 : 0,
            }))
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const payload = {
                question_text: questionText,
                question_type: questionType,
                image_url: imageUrl.trim() || null,
                options: options.map((opt, idx) => ({
                    id: opt.id,
                    option_label: opt.option_label,
                    option_text: opt.option_text,
                    score_weight: questionType === 'multiple_choice' ? (idx === correctOptionIdx ? 1 : 0) : 0,
                    disc_category: questionType === 'disc_matrix' ? opt.disc_category : null,
                })),
            }

            const res = await fetch(`/api/questions/${question.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })

            const result = await res.json()
            if(result.success) {
                setOpen(false)
                if(onSuccess) onSuccess()
            } else {
                alert(result.error || 'Gagal mengupdate soal')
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
                <button type="button" title="Edit Soal" className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                    <Pencil className="w-4 h-4" />
                </button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-xl bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-lg font-bold text-slate-900">
                        Edit Butir Soal #{question.question_order}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-500">
                        Perbarui teks pertanyaan, lampiran gambar, dan pilihan jawaban.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-2">
                    {/* Format Soal */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Format Soal</Label>
                        <select value={questionType} onChange={(e) => setQuestionType(e.target.value)}
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                                <option value="multiple_choice">
                                    Pilihan Ganda (TPA / Logika / Kognitif / Spasial)
                                </option>
                                <option value="disc_matrix">
                                    Matriks Kepribadian DISC (Dominance, Influence, Steadiness, Conscientiousness)
                                </option>
                        </select>
                    </div>

                    {/* Teks Pertanyaan */}
                    <div className="space-y-1.5">
                        <Label htmlFor="edit_q_text" className="text-xs font-semibold text-slate-700">
                            Teks Pertanyaan
                        </Label>
                        <textarea
                            id="edit_q_text"
                            required
                            rows={3}
                            value={questionText}
                            onChange={(e) => setQuestionText(e.target.value)}
                            className="w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:ring-indigo-500"
                            />
                    </div>

                    {/* URL Gambar */}
                    <div className="space-y-1.5">
                        <Label htmlFor="edit_q_img" className="text-xs font-semibold text-slate-700">
                            URL Gambar Lampiran (Opsional)
                        </Label>
                        <Input 
                            id="edit_q_img"
                            placeholder="https://example.com/gambar-soal.png"
                            value={imageUrl}
                            onChange={(e) => setImageUrl(e.target.value)}
                            className="rounded-xl text-sm"
                        />
                    </div>

                    {/* Opsi Jawaban */}
                    <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between">
                            <Label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                {questionType === 'multiple_choice' ? 'Pilihan Jawaban & Kunci Benar' : 'Pertanyaan Karakter DISC'}
                            </Label>
                            {questionType === 'multiple_choice' && (
                                <span className="text-[11px] text-slate-400">
                                    Pilih radio untuk jawaban benar (+1)
                                </span>
                            )}
                        </div>

                        {options.map((opt, idx) => (
                            <div key={opt.id || opt.option_label}
                            className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${questionType === 'multiple_choice' && correctOptionIdx === idx ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'}`}
                            >
                                {questionType === 'multiple_choice' && (
                                    <input  
                                        type="radio"
                                        name="edit_correct_option"
                                        checked={correctOptionIdx === idx}
                                        onChange={() => handleSelectCorrectOption(idx)}
                                        className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 shrink-0 cursor-pointer"
                                    />
                                )}

                                <span className="w-6 font-bold text-sm text-slate-700 shrink-0 text-center">
                                    {opt.option_label}.
                                </span>

                                <Input
                                    required
                                    placeholder={`Teks pilihan jawaban ${opt.option_label}...`}
                                    value={opt.option_text}
                                    onChange={(e) => handleOptionChange(idx, 'option_text', e.target.value)}
                                    className="bg-white rounded-lg text-sm flex-1 h-9"
                                />

                                {questionType === 'disc_matrix' && (
                                    <select value={opt.disc_category || 'D'}
                                        onChange={(e) => handleOptionChange(idx, 'disc_category', e.target.value)}
                                        className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white font-bold text-indigo-700 focus:outline-none"
                                    >
                                        <option value="D">D (Dominance)</option>
                                        <option value="I">I (Influence)</option>
                                        <option value="S">S (Steadiness)</option>
                                        <option value="C">C (Complieance)</option>
                                    </select>
                                )}
                            </div>
                        ))}
                    </div>

                    <DialogFooter className="pt-3">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-xl text-sm">
                            Batal
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm">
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