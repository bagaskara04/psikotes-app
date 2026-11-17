'use client'

import React, { useState } from 'react'
import {
    FileText,
    Printer,
    ShieldCheck,
    ShieldAlert,
    Brain,
    Award,
    Layers,
    Clock,
    Briefcase,
    Mail,
    Phone,
    User,
    Sparkles,
    CheckCircle2,
    XCircle,
    FileSearch,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ModalReviewAnswers } from './modal-review-answers'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'

interface ModalPsychogramProps {
    candidate: any
}

export function ModalPsychogram({ candidate }: ModalPsychogramProps) {
    const [open, setOpen] = useState(false)

    const sessions: any[] = candidate.candidate_sessions || []
    const isCompleted = sessions.length > 0 && sessions.every((s) => s.status === 'completed')

    // cari sesi disc dan sesi kognitif
    const discSession = sessions.find(
        (s) => s.test_packages?.category === 'Kepribadian' ||
            s.result_summary?.type === 'disc'
    )
    const cognitiveSessions = sessions.filter(
        (s) =>
            s.test_packages?.category !== 'Kepribadian' &&
            s.result_summary?.type === 'cognitive'
    )

    const discSummary = discSession?.result_summary
    const discScores = discSummary?.disc_scores || { D: 0, I: 0, S: 0, C: 0 }
    const totalDiscScore = Math.max(
        1,
        (discScores.D || 0) +
        (discScores.I || 0) +
        (discScores.S || 0) +
        (discScores.C || 0)
    )

    // hitung total pelanggaran anti-cheat
    const totalTabSwitches = sessions.reduce(
        (acc, s) => acc + (s.tab_switch_count || 0),
        0
    )

    // rata rata skor kognitif
    const avgCognitive =
        cognitiveSessions.length > 0
            ? Math.round(
                cognitiveSessions.reduce(
                    (acc, s) => acc + (s.total_score || 0),
                    0
                ) / cognitiveSessions.length
            )
            : null

    // evaluasi rekomendasi kelulusan
    const getRecommendation = () => {
        if (!isCompleted) return { status: 'Proses', text: 'Ujian Belum Selesai', color: 'bg-slate-100 text-slate-700' }
        if (avgCognitive !== null && avgCognitive >= 75 && totalTabSwitches <= 1) {
            return { status: 'Sangat Direkomendasikan', text: 'Kandidat menunjukkan performa kognitif unggul dan integritas tinggi.', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' }
        }
        if (avgCognitive !== null && avgCognitive >= 55) {
            return { status: 'Dipertimbangkan', text: 'Memenuhi standar minimum. Perlu pendalaman teknis pada sesi wawancara.', color: 'bg-blue-100 text-blue-800 border-blue-300' }
        }
        return { status: 'Tidak Disarankan', text: 'Skor kognitif atau integritas belum memenuhi kriteria kualifikasi posisi.', color: 'bg-rose-100 text-rose-800 border-rose-300' }
    }

    const recommendation = getRecommendation()

    const handlePrint = () => {
        window.print()
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    title="Lihat Rapor Psikogram"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors flex items-center gap-1.5 text-xs font-semibold px-2.5"
                >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Rapor</span>
                </button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-3xl bg-white rounded-3xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 print:p-0 print:border-none print:shadow-none">
                <DialogHeader className="border-b border-slate-100 pb-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                                    Laporan Resmi Asesmen Psikotes
                                </span>
                                {isCompleted ? (
                                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md flex items-center gap-1">
                                        <CheckCircle2 className="w-3 h-3" /> Ujian Selesai
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md flex items-center gap-1">
                                        <Clock className="w-3 h-3" /> Masih Berlangsung
                                    </span>
                                )}
                            </div>
                            <DialogTitle className="text-xl font-bold text-slate-900">
                                Psikogram: {candidate.full_name}
                            </DialogTitle>
                        </div>

                        {/* Tombol Aksi Header */}
                        <div className="flex items-center gap-2 print:hidden">
                            <ModalReviewAnswers
                                candidate={candidate}
                                triggerButton={
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="rounded-xl text-xs flex items-center gap-1.5 text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-semibold"
                                    >
                                        <FileSearch className="w-3.5 h-3.5" />
                                        <span>Review Jawaban</span>
                                    </Button>
                                }
                            />

                            <Button
                                onClick={handlePrint}
                                variant="outline"
                                size="sm"
                                className="rounded-xl text-xs flex items-center gap-1.5 text-slate-700 hover:bg-slate-100"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Cetak / PDF</span>
                            </Button>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* 1. Header Profil Kandidat */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 border border-slate-100 p-4 rounded-2xl text-xs">
                        <div>
                            <span className="text-slate-400 font-medium">Posisi Dilamar</span>
                            <p className="font-bold text-slate-800 mt-0.5 flex items-center gap-1">
                                <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                                {candidate.target_position}
                            </p>
                        </div>
                        <div>
                            <span className="text-slate-400 font-medium">Email</span>
                            <p className="font-bold text-slate-800 mt-0.5 flex items-center gap-1 truncate">
                                <Mail className="w-3.5 h-3.5 text-slate-500" />
                                {candidate.email}
                            </p>
                        </div>
                        <div>
                            <span className="text-slate-400 font-medium">No. Telepon</span>
                            <p className="font-bold text-slate-800 mt-0.5 flex items-center gap-1">
                                <Phone className="w-3.5 h-3.5 text-slate-500" />
                                {candidate.phone_number || '-'}
                            </p>
                        </div>
                        <div>
                            <span className="text-slate-400 font-medium">Tanggal Tes</span>
                            <p className="font-bold text-slate-800 mt-0.5 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-500" />
                                {new Date(candidate.created_at).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                })}
                            </p>
                        </div>
                    </div>
                    {/* 2. Banner Kesimpulan & Integritas Ujian */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* Rekomendasi Kelulusan */}
                        <div className={`sm:col-span-2 p-4 rounded-2xl border ${recommendation.color}`}>
                            <div className="flex items-center gap-2 mb-1">
                                <Award className="w-4 h-4 shrink-0" />
                                <span className="text-[11px] font-bold uppercase tracking-wider">
                                    Rekomendasi Hasil HR:
                                </span>
                                <span className="font-extrabold text-xs">{recommendation.status}</span>
                            </div>
                            <p className="text-xs leading-relaxed opacity-90">{recommendation.text}</p>
                        </div>
                        {/* Indikator Anti-Cheat */}
                        <div
                            className={`p-4 rounded-2xl border flex flex-col justify-between ${totalTabSwitches === 0
                                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                                    : 'bg-rose-50/80 border-rose-200 text-rose-950'
                                }`}
                        >
                            <div className="flex items-center gap-1.5 text-xs font-bold">
                                {totalTabSwitches === 0 ? (
                                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                ) : (
                                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                                )}
                                <span>Integritas Tes</span>
                            </div>
                            <div className="mt-2">
                                <p className="text-xl font-extrabold">
                                    {totalTabSwitches === 0 ? 'Bersih (100%)' : `${totalTabSwitches}x Pindah Tab`}
                                </p>
                                <p className="text-[10px] text-slate-500 mt-0.5">
                                    {totalTabSwitches === 0
                                        ? 'Kandidat fokus tanpa membuka jendela lain'
                                        : 'Terdeteksi meninggalkan layar tes'}
                                </p>
                            </div>
                        </div>
                    </div>
                    {/* 3. Hasil Tes Kepribadian (DISC) */}
                    {discSummary && (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <div className="flex items-center gap-2">
                                    <Brain className="w-4 h-4 text-indigo-600" />
                                    <h3 className="font-bold text-slate-900 text-sm">
                                        Profil Karakter & Gaya Kerja (DISC)
                                    </h3>
                                </div>
                                <span className="text-xs font-extrabold text-indigo-600 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full">
                                    Tipe Utama: {discSummary.dominant_trait}
                                </span>
                            </div>
                            {/* Judul & Deskripsi Karakter */}
                            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                                <h4 className="font-bold text-slate-900 text-xs mb-1">
                                    {discSummary.profile_title}
                                </h4>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    {discSummary.description}
                                </p>
                            </div>
                            {/* Bar Distribusi Karakter DISC */}
                            <div className="space-y-2.5 pt-1">
                                {[
                                    { label: 'Dominance (D)', key: 'D', color: 'bg-rose-500', barBg: 'bg-rose-50', textColor: 'text-rose-700' },
                                    { label: 'Influence (I)', key: 'I', color: 'bg-amber-500', barBg: 'bg-amber-50', textColor: 'text-amber-700' },
                                    { label: 'Steadiness (S)', key: 'S', color: 'bg-emerald-500', barBg: 'bg-emerald-50', textColor: 'text-emerald-700' },
                                    { label: 'Conscientiousness (C)', key: 'C', color: 'bg-indigo-500', barBg: 'bg-indigo-50', textColor: 'text-indigo-700' },
                                ].map((item) => {
                                    const val = discScores[item.key] || 0
                                    const pct = Math.round((val / totalDiscScore) * 100)
                                    return (
                                        <div key={item.key} className="space-y-1">
                                            <div className="flex justify-between text-xs font-semibold">
                                                <span className="text-slate-700">{item.label}</span>
                                                <span className={item.textColor}>
                                                    {val} Poin ({pct}%)
                                                </span>
                                            </div>
                                            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end print:hidden">
                                <ModalReviewAnswers
                                    candidate={candidate}
                                    triggerButton={
                                        <button
                                            type="button"
                                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5 hover:underline"
                                        >
                                            <FileSearch className="w-3.5 h-3.5" />
                                            <span>Lihat Rincian Seluruh Lembar Jawaban &rarr;</span>
                                        </button>
                                    }
                                />
                            </div>
                        </div>
                    )}
                    {/* 4. Hasil Tes Kognitif & Logika */}
                    {cognitiveSessions.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <div className="flex items-center gap-2">
                                    <Layers className="w-4 h-4 text-purple-600" />
                                    <h3 className="font-bold text-slate-900 text-sm">
                                        Kemampuan Kognitif & Logika
                                    </h3>
                                </div>
                                {avgCognitive !== null && (
                                    <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                                        Rata-rata: <strong className="text-indigo-600">{avgCognitive}%</strong>
                                    </span>
                                )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {cognitiveSessions.map((sess) => {
                                    const summary = sess.result_summary || {}
                                    const scorePct = sess.total_score || 0
                                    const grade = summary.grade || (scorePct >= 75 ? 'Baik' : 'Cukup')
                                    return (
                                        <div
                                            key={sess.id}
                                            className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between"
                                        >
                                            <div>
                                                <p className="font-bold text-slate-900 text-xs">
                                                    {sess.test_packages?.title}
                                                </p>
                                                <p className="text-[11px] text-slate-400 mt-0.5">
                                                    Akurasi: {summary.score || 0} / {summary.total_questions || '-'} Soal
                                                </p>
                                                <span
                                                    className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-bold ${scorePct >= 75
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : scorePct >= 50
                                                                ? 'bg-amber-100 text-amber-800'
                                                                : 'bg-rose-100 text-rose-800'
                                                        }`}
                                                >
                                                    Predikat: {grade}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-2xl font-extrabold text-indigo-600">
                                                    {scorePct}%
                                                </span>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end print:hidden">
                                <ModalReviewAnswers
                                    candidate={candidate}
                                    triggerButton={
                                        <button
                                            type="button"
                                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5 hover:underline"
                                        >
                                            <FileSearch className="w-3.5 h-3.5" />
                                            <span>Lihat Rincian Seluruh Lembar Jawaban &rarr;</span>
                                        </button>
                                    }
                                />
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}