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
    Sparkles,
    CheckCircle2,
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

type DiscTrait = 'D' | 'I' | 'S' | 'C'

interface DiscScores {
    D: number
    I: number
    S: number
    C: number
}

interface PsychogramSession {
    id: string
    status: string
    total_score: number | null
    tab_switch_count?: number
    result_summary?: {
        type?: string
        dominant_trait?: string
        profile_title?: string
        description?: string
        grade?: string
        score?: number
        total_questions?: number
        disc_scores?: Partial<Record<DiscTrait, number>>
        most_scores?: Partial<Record<DiscTrait, number>>
        least_scores?: Partial<Record<DiscTrait, number>>
    }
    test_packages?: {
        category?: string
        title?: string
    }
}

interface PsychogramCandidate {
    id: string
    full_name: string
    email: string
    target_position: string
    phone_number?: string | null
    created_at: string
    candidate_sessions?: PsychogramSession[]
}

interface ModalPsychogramProps {
    candidate: PsychogramCandidate
}

export function ModalPsychogram({ candidate }: ModalPsychogramProps) {
    const [open, setOpen] = useState(false)

    const sessions = candidate.candidate_sessions || []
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
    const toDiscScores = (scores?: Partial<Record<DiscTrait, number>>): DiscScores => ({
        D: scores?.D ?? 0,
        I: scores?.I ?? 0,
        S: scores?.S ?? 0,
        C: scores?.C ?? 0,
    })

    const discScores = toDiscScores(discSummary?.disc_scores)
    const totalDiscScore = Math.max(
        1,
        (discScores.D || 0) +
        (discScores.I || 0) +
        (discScores.S || 0) +
        (discScores.C || 0)
    )

    const mostScores = toDiscScores(discSummary?.most_scores ?? discScores)
    const leastScores = toDiscScores(discSummary?.least_scores)
    const mirrorScores = discSummary?.disc_scores
        ? toDiscScores(discSummary.disc_scores)
        : {
            D: mostScores.D - leastScores.D,
            I: mostScores.I - leastScores.I,
            S: mostScores.S - leastScores.S,
            C: mostScores.C - leastScores.C,
        }

    const getHighestTrait = (scores: DiscScores): DiscTrait => {
        let maxTrait: DiscTrait = 'D'
        let maxVal = -999
        for (const trait of ['D', 'I', 'S', 'C'] as const) {
            const val = scores[trait]
            if (val > maxVal) {
                maxVal = val
                maxTrait = trait
            }
        }
        return maxTrait
    }

    const maskHighest = getHighestTrait(mostScores)
    const coreHighest = getHighestTrait(leastScores)
    const mirrorHighest = discSummary?.dominant_trait || getHighestTrait(mirrorScores)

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

    // Fungsi Cetak / Unduh Dokumen Rapor Resmi ke format PDF (A4)
    const handlePrint = () => {
        const printWindow = window.open('', '_blank', 'width=950,height=900')
        if (!printWindow) {
            window.print()
            return
        }

        const companyName = (typeof window !== 'undefined' && localStorage.getItem('company_name')) || 'PT Green Energi Utama'
        const examDate = new Date(candidate.created_at || Date.now()).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
        const printDate = new Date().toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })

        const html = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Rapor Psikogram - ${candidate.full_name}</title>
  <style>
      @page { size: A4 portrait; margin: 12mm 15mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 11.5px; line-height: 1.5; background: #fff; }
    .header { border-bottom: 2.5px solid #4338ca; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 19px; font-weight: 800; color: #1e1b4b; letter-spacing: -0.3px; }
    .doc-type { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #4338ca; margin-top: 3px; }
    .doc-id { text-align: right; font-size: 10px; color: #64748b; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 4px; font-weight: 700; font-size: 10px; text-transform: uppercase; }
    .badge-success { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
    .badge-warn { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
    .badge-danger { background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
    .card-title { font-size: 10.5px; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
    .row { display: flex; justify-content: space-between; padding: 2.5px 0; font-size: 11px; }
    .label { color: #64748b; font-weight: 500; }
    .val { font-weight: 700; color: #0f172a; text-align: right; }
    .disc-container { margin: 14px 0; padding: 14px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; }
    .disc-bars { display: flex; gap: 14px; margin-top: 10px; }
    .disc-bar-col { flex: 1; text-align: center; }
    .bar-bg { height: 95px; background: #f1f5f9; border-radius: 6px; display: flex; align-items: flex-end; overflow: hidden; border: 1px solid #e2e8f0; }
    .bar-fill { width: 100%; border-radius: 5px 5px 0 0; }
    .bar-fill-D { background: #ef4444; }
    .bar-fill-I { background: #f59e0b; }
    .bar-fill-S { background: #10b981; }
    .bar-fill-C { background: #3b82f6; }
    .disc-label { font-weight: 800; font-size: 13px; margin-top: 6px; }
    .disc-val { font-size: 10px; color: #64748b; font-weight: 600; }
    .table-scores { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 11px; }
    .table-scores th { background: #f1f5f9; padding: 6px 10px; text-align: left; font-weight: 700; border: 1px solid #cbd5e1; color: #334155; }
    .table-scores td { padding: 6px 10px; border: 1px solid #e2e8f0; }
    .signatures { margin-top: 30px; display: flex; justify-content: space-between; page-break-inside: avoid; }
    .sign-box { text-align: center; width: 220px; }
    .sign-line { margin-top: 55px; border-top: 1px solid #0f172a; font-weight: 700; padding-top: 4px; font-size: 11px; }
    .footer-note { margin-top: 24px; text-align: center; font-size: 9.5px; color: #94a3b8; border-top: 1px dashed #cbd5e1; padding-top: 8px; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${companyName}</div>
      <div class="doc-type">Laporan Resmi Asesmen Psikotes & Psikogram</div>
    </div>
    <div class="doc-id">
      <div>Tanggal Ujian: <strong>${examDate}</strong></div>
      <div>Waktu Cetak: ${printDate} WIB</div>
      <div>Status: <strong>${isCompleted ? 'Lengkap / Selesai' : 'Belum Selesai'}</strong></div>
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-title">Identitas Kandidat</div>
      <div class="row"><span class="label">Nama Lengkap:</span><span class="val">${candidate.full_name}</span></div>
      <div class="row"><span class="label">Email:</span><span class="val">${candidate.email}</span></div>
      <div class="row"><span class="label">No. Telepon / WA:</span><span class="val">${candidate.phone_number || '-'}</span></div>
      <div class="row"><span class="label">Posisi yang Dilamar:</span><span class="val">${candidate.target_position}</span></div>
    </div>

    <div class="card">
      <div class="card-title">Hasil Keputusan Asesmen</div>
      <div class="row">
        <span class="label">Rekomendasi HR:</span>
        <span class="badge ${recommendation.status.includes('Sangat') || recommendation.status.includes('Prioritas') ? 'badge-success' : recommendation.status.includes('Dipertimbangkan') ? 'badge-warn' : 'badge-danger'}">
          ${recommendation.status}
        </span>
      </div>
      <div class="row"><span class="label">Integritas Anti-Cheat:</span><span class="val">${totalTabSwitches === 0 ? '✓ Bersih (0x Pelanggaran)' : `${totalTabSwitches}x Pindah Tab`}</span></div>
      <div class="row"><span class="label">Rata-rata Kognitif:</span><span class="val">${avgCognitive !== null ? `${avgCognitive}%` : '-'}</span></div>
      <div style="margin-top: 6px; font-size: 10px; color: #475569; font-style: italic; line-height: 1.4;">
        "${recommendation.text}"
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom: 14px;">
    <div class="card-title">Rincian Nilai Modul Ujian</div>
    <table class="table-scores">
      <thead>
        <tr>
          <th>Modul / Paket Tes</th>
          <th>Kategori</th>
          <th style="text-align: center;">Skor Hasil</th>
          <th style="text-align: center;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${sessions.map((s) => `
          <tr>
            <td><strong>${s.test_packages?.title || 'Modul Ujian'}</strong></td>
            <td>${s.test_packages?.category || '-'}</td>
            <td style="text-align: center; font-weight: 700; color: #4338ca;">${s.total_score !== null ? `${s.total_score}%` : '-'}</td>
            <td style="text-align: center;">${s.status === 'completed' ? '✓ Selesai' : 'Belum Selesai'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>

  <div class="disc-container">
    <div class="card-title">Analisis Profil Karakter Kepribadian (DISC)</div>
    <div style="font-size: 11px; color: #475569; margin-bottom: 8px;">
      Tipe Karakter Dominan: <strong style="color: #4338ca; font-size: 12px;">${discSummary?.dominant_trait || 'Belum Teranalisis'}</strong>
    </div>
    <div class="disc-bars">
      <div class="disc-bar-col">
        <div class="bar-bg"><div class="bar-fill bar-fill-D" style="height: ${Math.round(((discScores.D || 0) / totalDiscScore) * 100)}%;"></div></div>
        <div class="disc-label" style="color: #ef4444;">D</div>
        <div class="disc-val">${discScores.D || 0} (${Math.round(((discScores.D || 0) / totalDiscScore) * 100)}%)</div>
        <div style="font-size: 9px; color: #64748b;">Dominance</div>
      </div>
      <div class="disc-bar-col">
        <div class="bar-bg"><div class="bar-fill bar-fill-I" style="height: ${Math.round(((discScores.I || 0) / totalDiscScore) * 100)}%;"></div></div>
        <div class="disc-label" style="color: #f59e0b;">I</div>
        <div class="disc-val">${discScores.I || 0} (${Math.round(((discScores.I || 0) / totalDiscScore) * 100)}%)</div>
        <div style="font-size: 9px; color: #64748b;">Influence</div>
      </div>
      <div class="disc-bar-col">
        <div class="bar-bg"><div class="bar-fill bar-fill-S" style="height: ${Math.round(((discScores.S || 0) / totalDiscScore) * 100)}%;"></div></div>
        <div class="disc-label" style="color: #10b981;">S</div>
        <div class="disc-val">${discScores.S || 0} (${Math.round(((discScores.S || 0) / totalDiscScore) * 100)}%)</div>
        <div style="font-size: 9px; color: #64748b;">Steadiness</div>
      </div>
      <div class="disc-bar-col">
        <div class="bar-bg"><div class="bar-fill bar-fill-C" style="height: ${Math.round(((discScores.C || 0) / totalDiscScore) * 100)}%;"></div></div>
        <div class="disc-label" style="color: #3b82f6;">C</div>
        <div class="disc-val">${discScores.C || 0} (${Math.round(((discScores.C || 0) / totalDiscScore) * 100)}%)</div>
        <div style="font-size: 9px; color: #64748b;">Compliance</div>
      </div>
    </div>
  </div>

  <div class="signatures">
    <div class="sign-box">
      <div>Mengetahui,</div>
      <div style="font-weight: 600;">Tim Asesor & Psikolog</div>
      <div class="sign-line">( ............................................ )</div>
    </div>
    <div class="sign-box">
      <div>Disetujui,</div>
      <div style="font-weight: 600;">HR & Talent Acquisition</div>
      <div class="sign-line">( ............................................ )</div>
    </div>
  </div>

  <div class="footer-note">
    Dokumen ini digenerate secara otomatis oleh PsychoTest HR Enterprise System. Validitas hasil mengacu pada integritas dan keaslian pengerjaan ujian.
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 400);
    };
  </script>
</body>
</html>
        `

        printWindow.document.open()
        printWindow.document.write(html)
        printWindow.document.close()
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
                                    { label: 'Dominance (D)', key: 'D' as const, color: 'bg-rose-500', barBg: 'bg-rose-50', textColor: 'text-rose-700' },
                                    { label: 'Influence (I)', key: 'I' as const, color: 'bg-amber-500', barBg: 'bg-amber-50', textColor: 'text-amber-700' },
                                    { label: 'Steadiness (S)', key: 'S' as const, color: 'bg-emerald-500', barBg: 'bg-emerald-50', textColor: 'text-emerald-700' },
                                    { label: 'Conscientiousness (C)', key: 'C' as const, color: 'bg-indigo-500', barBg: 'bg-indigo-50', textColor: 'text-indigo-700' },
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

                            {/* Grafik 3 resmi DISC: mask, core, dan mirror  */}
                            <div className="pt-4 border-t border-slate-100 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center justify-between">
                                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                            Analisis 3 Grafik Perilaku (Standar Baku DISC)
                                        </h4>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-medium">
                                        Berdasarkan Respon P (Paling) & K (Kurang)
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    {/* Grafik 1: Mask */}
                                    <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/30 space-y-2.5">
                                        <div className="flex items-center justify-between border-b border-indigo-100/60 pb-2">
                                            <div>
                                                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">
                                                    Grafik 1: Mask
                                                </span>
                                                <p className="text-[11px] font-semibold text-slate-800">
                                                    Perilaku di Tempat Kerja
                                                </p>
                                            </div>
                                            <span className="text-xs font-black text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-200">
                                                {maskHighest}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-slate-500 leading-tight">
                                            Respon adaptasi dan karakter yang ditampilkan kandidat saat berada di lingkungan sosial/kantor.
                                        </p>
                                        <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                                            {[
                                                { label: 'D', val: mostScores.D || 0, color: 'text-rose-600', bg: 'bg-rose-50' },
                                                { label: 'I', val: mostScores.I || 0, color: 'text-amber-600', bg: 'bg-amber-50' },
                                                { label: 'S', val: mostScores.S || 0, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                                                { label: 'C', val: mostScores.C || 0, color: 'text-indigo-600', bg: 'bg-indigo-50' },
                                            ].map((col) => (
                                                <div key={col.label} className={`p-1.5 rounded-lg border border-slate-200/60 ${col.bg}`}>
                                                    <span className={`text-[10px] font-bold ${col.color}`}>{col.label}</span>
                                                    <p className="text-xs font-black text-slate-800 mt-0.5">{col.val}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* GRAFIK 2: CORE (UNDER PRESSURE) */}
                                    <div className="p-3.5 rounded-xl border border-rose-100 bg-rose-50/30 space-y-2.5">
                                        <div className="flex items-center justify-between border-b border-rose-100/60 pb-2">
                                            <div>
                                                <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                                                    Grafik 2: Core
                                                </span>
                                                <p className="text-[11px] font-semibold text-slate-800">
                                                    Di Bawah Tekanan / Stres
                                                </p>
                                            </div>
                                            <span className="text-xs font-black text-rose-700 bg-white px-2 py-0.5 rounded-md border border-rose-200">
                                                {coreHighest}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-slate-500 leading-tight">
                                            Karakter asli yang muncul secara spontan saat menghadapi tekanan berat atau situasi darurat.
                                        </p>
                                        <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                                            {[
                                                { label: 'D', val: leastScores.D || 0, color: 'text-rose-600', bg: 'bg-rose-50' },
                                                { label: 'I', val: leastScores.I || 0, color: 'text-amber-600', bg: 'bg-amber-50' },
                                                { label: 'S', val: leastScores.S || 0, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                                                { label: 'C', val: leastScores.C || 0, color: 'text-indigo-600', bg: 'bg-indigo-50' },
                                            ].map((col) => (
                                                <div key={col.label} className={`p-1.5 rounded-lg border border-slate-200/60 ${col.bg}`}>
                                                    <span className={`text-[10px] font-bold ${col.color}`}>{col.label}</span>
                                                    <p className="text-xs font-black text-slate-800 mt-0.5">{col.val}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Grafik 3: Mirror (perceived self) */}
                                    <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/30 space-y-2.5">
                                        <div className="flex items-center justify-between border-b border-emerald-100/60 pb-2">
                                            <div>
                                                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                                                    Grafik 3: Mirror
                                                </span>
                                                <p className="text-[11px] font-semibold text-slate-800">
                                                    Karakter Asli Sehari-hari
                                                </p>
                                            </div>
                                            <span className="text-xs font-black text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                                                {mirrorHighest}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-slate-500 leading-tight">
                                            Sintesis keseimbangan diri (Selisih M - L) yang membentuk pola perilaku kerja konsisten.
                                        </p>
                                        <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                                            {[
                                                { label: 'D', val: mirrorScores.D || 0, color: 'text-rose-600', bg: 'bg-rose-50' },
                                                { label: 'I', val: mirrorScores.I || 0, color: 'text-amber-600', bg: 'bg-amber-50' },
                                                { label: 'S', val: mirrorScores.S || 0, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                                                { label: 'C', val: mirrorScores.C || 0, color: 'text-indigo-600', bg: 'bg-indigo-50' },
                                            ].map((col) => (
                                                <div key={col.label} className={`p-1.5 rounded-lg border border-slate-200/60 ${col.bg}`}>
                                                    <span className={`text-[10px] font-bold ${col.color}`}>{col.label}</span>
                                                    <p className="text-xs font-black text-slate-800 mt-0.5">
                                                        {(col.val > 0) ? `+${col.val}` : col.val}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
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