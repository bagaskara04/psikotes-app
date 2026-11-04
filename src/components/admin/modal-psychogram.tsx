'use client'

import React, {useState} from 'react'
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
} from 'lucide-react'
import {Button} from '@/components/ui/button'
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

export function ModalPsychogram({candidate}: ModalPsychogramProps) {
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
    const discScores = discSummary?.disc_scores || {D: 0, I: 0, S: 0, C: 0}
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
                    <div className="flex items-center justify-between flex-warp gap-3">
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

                        {/* Tombol Cetak / PDF */}
                        <Button
                            onClick={handlePrint}
                            variant="outline"
                            size="sm"
                            className="rounded-xl text-xs flex items-center gap-1.5 text-slate-700 hover:bg-slate-100 print:hidden"
                        >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Cetak / PDF</span>
                        </Button>
                    </div>
                </DialogHeader>

                <div>

                </div>
            </DialogContent>
        </Dialog>
    )

}