'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Pencil, Loader2, Check, ChevronDown, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// =====================================================
// INTERFACES
// =====================================================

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

// =====================================================
// KELAS SCROLLBAR (tipis, rounded, serasi dengan tema indigo/slate)
// =====================================================

const SCROLLBAR_CLASS = `
  [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]
  [&::-webkit-scrollbar]:w-1.5
  [&::-webkit-scrollbar-track]:bg-transparent
  [&::-webkit-scrollbar-thumb]:rounded-full
  [&::-webkit-scrollbar-thumb]:bg-slate-300
  [&::-webkit-scrollbar-thumb:hover]:bg-indigo-400
`

// =====================================================
// DROPDOWN CUSTOM (pengganti <select> bawaan browser)
// =====================================================

interface SelectOption {
    value: string
    label: string
    description?: string
    dotClass?: string
}

function CustomSelect({
    value,
    options,
    onChange,
    placeholder = 'Pilih...',
    dropUp = false,
    compact = false,
}: {
    value: string
    options: SelectOption[]
    onChange: (value: string) => void
    placeholder?: string
    dropUp?: boolean
    compact?: boolean
}) {
    const [open, setOpen] = useState(false)
    const wrapperRef = useRef<HTMLDivElement>(null)

    // Tutup dropdown saat klik di luar
    useEffect(() => {
        if (!open) return
        const handleClickOutside = (e: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [open])

    const selected = options.find((o) => o.value === value)

    return (
        <div ref={wrapperRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border bg-white text-left transition-all ${
                    compact ? 'h-9 px-3 text-xs' : 'h-11 px-4 text-sm'
                } ${
                    open
                        ? 'border-indigo-500 ring-4 ring-indigo-100'
                        : 'border-slate-200 hover:border-indigo-300'
                }`}
            >
                <span className="flex items-center gap-2 min-w-0">
                    {selected?.dotClass && (
                        <span className={`h-2 w-2 shrink-0 rounded-full ${selected.dotClass}`} />
                    )}
                    <span
                        className={`truncate ${
                            selected ? 'font-medium text-slate-800' : 'text-slate-400'
                        }`}
                    >
                        {selected?.label || placeholder}
                    </span>
                </span>
                <ChevronDown
                    size={compact ? 14 : 18}
                    className={`shrink-0 text-slate-500 transition-transform ${
                        open ? 'rotate-180' : ''
                    }`}
                />
            </button>

            {open && (
                <div
                    className={`absolute left-0 right-0 z-[60] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-200/70 ${
                        dropUp ? 'bottom-full mb-2' : 'top-full mt-2'
                    }`}
                >
                    <div className={`max-h-60 overflow-y-auto pr-0.5 ${SCROLLBAR_CLASS}`}>
                        {options.map((opt) => {
                            const isActive = opt.value === value
                            return (
                                <button
                                    type="button"
                                    key={opt.value}
                                    onClick={() => {
                                        onChange(opt.value)
                                        setOpen(false)
                                    }}
                                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-all duration-200 ${
                                        isActive
                                            ? 'bg-indigo-100 text-indigo-700'
                                            : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                                    }`}
                                >
                                    <span className="flex items-center gap-2 min-w-0">
                                        {opt.dotClass && (
                                            <span className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`} />
                                        )}
                                        <span className="min-w-0">
                                            <span
                                                className={`block truncate ${
                                                    compact ? 'text-xs' : 'text-sm'
                                                } ${isActive ? 'font-semibold' : 'font-medium'}`}
                                            >
                                                {opt.label}
                                            </span>
                                            {opt.description && (
                                                <span className="block text-[11px] text-slate-400 font-normal mt-0.5">
                                                    {opt.description}
                                                </span>
                                            )}
                                        </span>
                                    </span>
                                    {isActive && <Check size={16} className="shrink-0" />}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}

const QUESTION_TYPE_OPTIONS: SelectOption[] = [
    {
        value: 'multiple_choice',
        label: 'Pilihan Ganda',
        description: 'TPA / Logika / Kognitif / Spasial',
    },
    {
        value: 'disc_matrix',
        label: 'Matriks Kepribadian DISC',
        description: 'Dominance, Influence, Steadiness, Compliance',
    },
]

const DISC_OPTIONS: SelectOption[] = [
    { value: 'D', label: 'D (Dominance)', dotClass: 'bg-rose-500' },
    { value: 'I', label: 'I (Influence)', dotClass: 'bg-amber-500' },
    { value: 'S', label: 'S (Steadiness)', dotClass: 'bg-emerald-500' },
    { value: 'C', label: 'C (Compliance)', dotClass: 'bg-sky-500' },
]

// =====================================================
// MAIN COMPONENT
// =====================================================

export function ModalEditQuestion({ question, onSuccess }: ModalEditQuestionProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const [questionText, setQuestionText] = useState(question.question_text)
    const [questionType, setQuestionType] = useState(question.question_type || 'multiple_choice')
    const [imageUrl, setImageUrl] = useState(question.image_url || '')
    const [correctOptionIdx, setCorrectOptionIdx] = useState(0)
    const [options, setOptions] = useState<QuestionOption[]>([])

    // inisialisasi data ketika modal dibuka
    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen)
        if (isOpen) {
            setErrorMessage(null)
            setQuestionText(question.question_text)
            setQuestionType(question.question_type || 'multiple_choice')
            setImageUrl(question.image_url || '')

            const opts =
                question.question_options && question.question_options.length > 0
                    ? [...question.question_options].sort((a, b) =>
                          a.option_label.localeCompare(b.option_label),
                      )
                    : [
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
            updated[idx] = { ...updated[idx], [field]: value }
            return updated
        })
    }

    const handleSelectCorrectOption = (idx: number) => {
        setCorrectOptionIdx(idx)
        setOptions((prev) =>
            prev.map((opt, i) => ({
                ...opt,
                score_weight: i === idx ? 1 : 0,
            })),
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setErrorMessage(null)

        try {
            const payload = {
                question_text: questionText,
                question_type: questionType,
                image_url: imageUrl.trim() || null,
                options: options.map((opt, idx) => ({
                    id: opt.id,
                    option_label: opt.option_label,
                    option_text: opt.option_text,
                    score_weight:
                        questionType === 'multiple_choice'
                            ? idx === correctOptionIdx
                                ? 1
                                : 0
                            : 0,
                    disc_category: questionType === 'disc_matrix' ? opt.disc_category : null,
                })),
            }

            const res = await fetch(`/api/questions/${question.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })

            // .catch agar tidak crash kalau server membalas HTML (misalnya 404)
            const result = await res.json().catch(() => null)

            if (res.ok && result?.success) {
                setOpen(false)
                if (onSuccess) onSuccess()
            } else {
                setErrorMessage(
                    result?.error || `Gagal mengupdate soal (error ${res.status}).`,
                )
            }
        } catch (err: any) {
            setErrorMessage(err?.message || 'Terjadi kesalahan jaringan saat menyimpan soal.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    title="Edit Soal"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                >
                    <Pencil className="w-4 h-4" />
                </button>
            </DialogTrigger>

            {/* Layout: header tetap, isi form scroll, footer tetap */}
            <DialogContent className="sm:max-w-xl w-[calc(100%-2rem)] bg-white rounded-2xl max-h-[90vh] overflow-hidden flex flex-col gap-0 p-0">
                <DialogHeader className="shrink-0 px-6 pt-6 pb-4 border-b border-slate-100">
                    <DialogTitle className="text-lg font-bold text-slate-900">
                        Edit Butir Soal #{question.question_order}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-500">
                        Perbarui teks pertanyaan, lampiran gambar, dan pilihan jawaban.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                    {/* Area isi yang bisa di-scroll */}
                    <div
                        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 space-y-4 ${SCROLLBAR_CLASS}`}
                    >
                        {/* Format Soal (dropdown custom) */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-700">
                                Format Soal
                            </Label>
                            <CustomSelect
                                value={questionType}
                                options={QUESTION_TYPE_OPTIONS}
                                onChange={setQuestionType}
                            />
                        </div>

                        {/* Teks Pertanyaan */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="edit_q_text"
                                className="text-xs font-semibold text-slate-700"
                            >
                                Teks Pertanyaan
                            </Label>
                            <textarea
                                id="edit_q_text"
                                required
                                rows={3}
                                value={questionText}
                                onChange={(e) => setQuestionText(e.target.value)}
                                className={`w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 resize-y ${SCROLLBAR_CLASS}`}
                            />
                        </div>

                        {/* URL Gambar */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="edit_q_img"
                                className="text-xs font-semibold text-slate-700"
                            >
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
                            <div className="flex items-center justify-between gap-2">
                                <Label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                    {questionType === 'multiple_choice'
                                        ? 'Pilihan Jawaban & Kunci Benar'
                                        : 'Pernyataan Karakter DISC'}
                                </Label>
                                {questionType === 'multiple_choice' && (
                                    <span className="text-[11px] text-slate-400 text-right">
                                        Pilih radio untuk jawaban benar (+1)
                                    </span>
                                )}
                            </div>

                            {options.map((opt, idx) => (
                                <div
                                    key={opt.id || opt.option_label}
                                    className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                                        questionType === 'multiple_choice' &&
                                        correctOptionIdx === idx
                                            ? 'border-emerald-300 bg-emerald-50/40'
                                            : 'border-slate-200 bg-slate-50/50'
                                    }`}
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
                                        onChange={(e) =>
                                            handleOptionChange(idx, 'option_text', e.target.value)
                                        }
                                        className="bg-white rounded-lg text-sm flex-1 h-9"
                                    />

                                    {/* Dropdown kategori DISC (custom) */}
                                    {questionType === 'disc_matrix' && (
                                        <div className="w-40 shrink-0">
                                            <CustomSelect
                                                compact
                                                dropUp={idx >= 2}
                                                value={opt.disc_category || 'D'}
                                                options={DISC_OPTIONS}
                                                onChange={(val) =>
                                                    handleOptionChange(idx, 'disc_category', val)
                                                }
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer tetap di bawah */}
                    <div className="shrink-0 border-t border-slate-200 bg-white px-6 py-3 space-y-3">
                        {/* Pesan error inline (pengganti alert bawaan browser) */}
                        {errorMessage && (
                            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                                <p className="text-xs leading-relaxed text-rose-900">
                                    {errorMessage}
                                </p>
                            </div>
                        )}

                        <div className="flex justify-end items-center gap-3">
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
                                {loading ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                                        <span>Menyimpan...</span>
                                    </>
                                ) : (
                                    'Simpan Perubahan'
                                )}
                            </Button>
                        </div>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}