'use client'

import React, { useState } from 'react'
import {
    FileSearch,
    CheckCircle2,
    XCircle,
    AlertCircle,
    HelpCircle,
    User,
    Briefcase,
    Mail,
    Clock,
    ShieldAlert,
    ShieldCheck,
    Layers,
    Loader2,
    Printer,
    ExternalLink,
    Filter,
} from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface ModalReviewAnswersProps {
    candidate: {
        id: string
        full_name: string
        target_position?: string
        email?: string
    }
    triggerButton?: React.ReactNode
}

export function ModalReviewAnswers({
    candidate,
    triggerButton,
}: ModalReviewAnswersProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [data, setData] = useState<any>(null)
    const [activePkgIdx, setActivePkgIdx] = useState(0)
    const [filterStatus, setFilterStatus] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all')

    const fetchAnswers = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/candidates/${candidate.id}/answers`)
            const json = await res.json()
            if (json.success) {
                setData(json.data)
                setActivePkgIdx(0)
                setFilterStatus('all')
            } else {
                alert(json.error || 'Gagal memuat lembar jawaban kandidat.')
            }
        } catch (err) {
            console.error('Error fetching candidate answers:', err)
            alert('Terjadi kesalahan jaringan saat memuat jawaban.')
        } finally {
            setLoading(false)
        }
    }

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen)
        if (isOpen) {
            fetchAnswers()
        }
    }

    const currentPkg = data?.packages?.[activePkgIdx]
    const questions: any[] = currentPkg?.questions || []

    const filteredQuestions = questions.filter((q) => {
        if (filterStatus === 'all') return true
        return q.status === filterStatus
    })

    const isPersonality = currentPkg?.category === 'Kepribadian'

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                {triggerButton ? (
                    triggerButton
                ) : (
                    <button
                        type="button"
                        title="Review Lembar Jawaban Detail"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors flex items-center gap-1.5 text-xs font-semibold px-2.5"
                    >
                        <FileSearch className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Jawaban</span>
                    </button>
                )}
            </DialogTrigger>

            <DialogContent className="sm:max-w-4xl bg-white rounded-3xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 print:p-0 print:border-none print:shadow-none">
                {/* Header Dialog */}
                <DialogHeader className="border-b border-slate-100 pb-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                                    <FileSearch className="w-5 h-5" />
                                </span>
                                <div>
                                    <DialogTitle className="text-xl font-bold text-slate-900 leading-tight">
                                        Lembar Jawaban Asesmen
                                    </DialogTitle>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Audit butir soal, opsi yang dipilih kandidat, dan verifikasi kunci jawaban
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Tombol Cetak */}
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.print()}
                                className="rounded-xl text-xs font-semibold text-slate-700 border-slate-200 flex items-center gap-1.5 hover:bg-slate-50"
                            >
                                <Printer className="w-3.5 h-3.5 text-slate-500" />
                                <span>Cetak Lembar</span>
                            </Button>
                        </div>
                    </div>

                    {/* Info Profil Kandidat Singkat */}
                    <div className="mt-4 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex flex-wrap items-center justify-between gap-4 text-xs">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                                {candidate.full_name?.substring(0, 2).toUpperCase() || 'KD'}
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900 text-sm">
                                    {candidate.full_name}
                                </h3>
                                <div className="text-slate-500 flex items-center gap-2 text-[11px] mt-0.5">
                                    {candidate.target_position && (
                                        <span className="flex items-center gap-1 font-medium text-slate-700">
                                            <Briefcase className="w-3 h-3 text-slate-400" />
                                            {candidate.target_position}
                                        </span>
                                    )}
                                    {candidate.email && (
                                        <span className="flex items-center gap-1">
                                            • <Mail className="w-3 h-3 text-slate-400" />
                                            {candidate.email}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Status Anti-cheat */}
                        {currentPkg && (
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] text-slate-500">Integritas Ujian:</span>
                                {currentPkg.tab_switch_count > 0 ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                        <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                                        {currentPkg.tab_switch_count}x Pindah Tab
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                        Aman (0x Pindah Tab)
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </DialogHeader>

                {/* Body Dialog */}
                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                        <p className="text-xs font-medium">Memuat butir soal dan jawaban kandidat...</p>
                    </div>
                ) : !data?.packages || data.packages.length === 0 ? (
                    <div className="py-16 text-center text-slate-400">
                        <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-semibold text-slate-700">Belum Ada Sesi Ujian</p>
                        <p className="text-xs text-slate-400 mt-1">Kandidat ini belum memulai atau menyelesaikan modul psikotes.</p>
                    </div>
                ) : (
                    <div className="space-y-6 pt-2">
                        {/* Tab Pemilihan Paket Ujian */}
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-100">
                            {data.packages.map((pkg: any, idx: number) => {
                                const isActive = idx === activePkgIdx
                                return (
                                    <button
                                        key={pkg.session_id}
                                        onClick={() => {
                                            setActivePkgIdx(idx)
                                            setFilterStatus('all')
                                        }}
                                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
                                            isActive
                                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                                        }`}
                                    >
                                        <Layers className="w-3.5 h-3.5" />
                                        <span>{pkg.title}</span>
                                        <span
                                            className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                                                isActive
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-slate-200 text-slate-700'
                                            }`}
                                        >
                                            {pkg.category === 'Kepribadian'
                                                ? 'DISC'
                                                : `${pkg.stats?.accuracy_percentage}%`}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>

                        {/* Ringkasan Skor & Statistik Modul Terpilih */}
                        {currentPkg && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Soal</p>
                                    <p className="text-xl font-extrabold text-slate-900 mt-1">
                                        {currentPkg.stats?.total_questions}
                                    </p>
                                    <p className="text-[10px] text-slate-500 mt-0.5">
                                        Dijawab: {currentPkg.stats?.answered_count} soal
                                    </p>
                                </div>

                                {!isPersonality ? (
                                    <>
                                        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                                Benar
                                            </p>
                                            <p className="text-xl font-extrabold text-emerald-700 mt-1 flex items-center gap-1.5">
                                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                                {currentPkg.stats?.correct_count}
                                            </p>
                                            <p className="text-[10px] text-emerald-600 mt-0.5">
                                                Poin Akurasi: {currentPkg.stats?.accuracy_percentage}%
                                            </p>
                                        </div>

                                        <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/80">
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                                                Salah
                                            </p>
                                            <p className="text-xl font-extrabold text-rose-700 mt-1 flex items-center gap-1.5">
                                                <XCircle className="w-5 h-5 text-rose-600" />
                                                {currentPkg.stats?.incorrect_count}
                                            </p>
                                            <p className="text-[10px] text-rose-600 mt-0.5">
                                                Jawaban keliru
                                            </p>
                                        </div>

                                        <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                                                Kosong
                                            </p>
                                            <p className="text-xl font-extrabold text-amber-700 mt-1 flex items-center gap-1.5">
                                                <HelpCircle className="w-5 h-5 text-amber-600" />
                                                {currentPkg.stats?.unanswered_count}
                                            </p>
                                            <p className="text-[10px] text-amber-600 mt-0.5">
                                                Tidak dijawab
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <div className="col-span-3 p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex items-center justify-between">
                                        <div>
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                                                Tipe Modul Kepribadian (DISC)
                                            </p>
                                            <p className="text-xs text-indigo-900 mt-1">
                                                Modul ini mengidentifikasi profil perilaku Dominance (D), Influence (I), Steadiness (S), & Compliance (C).
                                            </p>
                                        </div>
                                        <span className="px-3 py-1.5 rounded-xl font-bold bg-indigo-600 text-white text-xs shrink-0">
                                            Non-Kognitif
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Filter Bar (Khusus Kognitif) */}
                        {!isPersonality && (
                            <div className="flex items-center justify-between gap-2 pt-2">
                                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                    <Filter className="w-3.5 h-3.5 text-slate-400" />
                                    Filter Jawaban:
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => setFilterStatus('all')}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                            filterStatus === 'all'
                                                ? 'bg-slate-900 text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        Semua ({questions.length})
                                    </button>
                                    <button
                                        onClick={() => setFilterStatus('correct')}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                            filterStatus === 'correct'
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                        }`}
                                    >
                                        Benar ({currentPkg?.stats?.correct_count})
                                    </button>
                                    <button
                                        onClick={() => setFilterStatus('incorrect')}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                            filterStatus === 'incorrect'
                                                ? 'bg-rose-600 text-white'
                                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                                        }`}
                                    >
                                        Salah ({currentPkg?.stats?.incorrect_count})
                                    </button>
                                    <button
                                        onClick={() => setFilterStatus('unanswered')}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                            filterStatus === 'unanswered'
                                                ? 'bg-amber-600 text-white'
                                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                        }`}
                                    >
                                        Kosong ({currentPkg?.stats?.unanswered_count})
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Daftar Butir Soal dan Jawaban */}
                        <div className="space-y-4 pt-1">
                            {filteredQuestions.length === 0 ? (
                                <div className="py-12 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                    <p className="text-xs font-medium">Tidak ada soal dengan filter status ini.</p>
                                </div>
                            ) : (
                                filteredQuestions.map((q: any) => {
                                    return (
                                        <div
                                            key={q.id}
                                            className={`p-5 rounded-2xl border transition-all ${
                                                q.status === 'correct'
                                                    ? 'bg-white border-slate-200 shadow-2xs'
                                                    : q.status === 'incorrect'
                                                        ? 'bg-rose-50/30 border-rose-200 shadow-2xs'
                                                        : 'bg-slate-50/60 border-slate-200'
                                            }`}
                                        >
                                            {/* Nomor Soal & Status Badge */}
                                            <div className="flex items-start justify-between gap-3 mb-2.5">
                                                <span className="text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                                                    Soal #{q.order}
                                                </span>

                                                {!isPersonality ? (
                                                    q.status === 'correct' ? (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                            Jawaban Benar (+1 Poin)
                                                        </span>
                                                    ) : q.status === 'incorrect' ? (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-700 bg-rose-100/80 px-2.5 py-0.5 rounded-full border border-rose-200">
                                                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                                            Jawaban Salah (0 Poin)
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-200">
                                                            <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                                                            Tidak Dijawab
                                                        </span>
                                                    )
                                                ) : (
                                                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                                                        Karakter Kerja
                                                    </span>
                                                )}
                                            </div>

                                            {/* Pertanyaan */}
                                            <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed mb-3">
                                                {q.text}
                                            </p>

                                            {/* Gambar Soal (Jika Ada) */}
                                            {q.image_url && (
                                                <div className="mb-4 max-w-sm rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-2">
                                                    <img
                                                        src={q.image_url}
                                                        alt={`Gambar Soal #${q.order}`}
                                                        className="w-full h-auto object-contain rounded-lg max-h-48"
                                                    />
                                                </div>
                                            )}

                                            {/* Pilihan Opsi */}
                                            <div className="space-y-2 mt-3">
                                                {q.options?.map((opt: any) => {
                                                    const isSelected = opt.is_candidate_selected
                                                    const isCorrect = opt.is_correct_option

                                                    let optionClasses = 'border-slate-200 bg-slate-50/70 text-slate-700'
                                                    let badge = null

                                                    if (!isPersonality) {
                                                        if (isSelected && isCorrect) {
                                                            optionClasses =
                                                                'border-emerald-500 bg-emerald-50/90 text-emerald-900 font-bold ring-1 ring-emerald-500/30'
                                                            badge = (
                                                                <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-black text-emerald-800 bg-emerald-200 px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0">
                                                                    ✓ Pilihan Kandidat (Benar)
                                                                </span>
                                                            )
                                                        } else if (isSelected && !isCorrect) {
                                                            optionClasses =
                                                                'border-rose-400 bg-rose-50/90 text-rose-900 font-semibold ring-1 ring-rose-400/30'
                                                            badge = (
                                                                <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-black text-rose-800 bg-rose-200 px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0">
                                                                    ✗ Pilihan Kandidat (Salah)
                                                                </span>
                                                            )
                                                        } else if (isCorrect && !isSelected) {
                                                            optionClasses =
                                                                'border-emerald-300 bg-emerald-50/40 text-emerald-800 border-dashed font-medium'
                                                            badge = (
                                                                <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md shrink-0">
                                                                    Kunci Jawaban yang Benar
                                                                </span>
                                                            )
                                                        }
                                                    } else {
                                                        // DISC Personality
                                                        if (isSelected) {
                                                            optionClasses =
                                                                'border-indigo-500 bg-indigo-50/90 text-indigo-950 font-bold ring-1 ring-indigo-500/30'
                                                            badge = (
                                                                <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-black text-indigo-700 bg-indigo-200 px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0">
                                                                    ✓ Dipilih Kandidat
                                                                </span>
                                                            )
                                                        }
                                                    }

                                                    return (
                                                        <div
                                                            key={opt.id}
                                                            className={`p-3 rounded-xl border flex items-center gap-3 text-xs transition-colors ${optionClasses}`}
                                                        >
                                                            <span
                                                                className={`w-6 h-6 rounded-lg font-black text-[11px] flex items-center justify-center shrink-0 ${
                                                                    isSelected
                                                                        ? isPersonality
                                                                            ? 'bg-indigo-600 text-white'
                                                                            : isCorrect
                                                                                ? 'bg-emerald-600 text-white'
                                                                                : 'bg-rose-600 text-white'
                                                                        : isCorrect && !isPersonality
                                                                            ? 'bg-emerald-200 text-emerald-800'
                                                                            : 'bg-slate-200 text-slate-700'
                                                                }`}
                                                            >
                                                                {opt.option_label}
                                                            </span>

                                                            <span className="flex-1">
                                                                {opt.option_text}
                                                            </span>

                                                            {opt.disc_category && (
                                                                <span className="px-1.5 py-0.5 bg-slate-200/80 rounded text-[10px] font-mono font-bold text-slate-600">
                                                                    Tipe {opt.disc_category}
                                                                </span>
                                                            )}

                                                            {badge}
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}

