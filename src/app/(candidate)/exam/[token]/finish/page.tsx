'use client'

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import {
    CheckCircle2,
    ShieldCheck,
    User,
    Briefcase,
    Lock,
} from 'lucide-react'

export default function ExamFinishPage() {
    const params = useParams()
    const token = params?.token as string

    const [candidate, setCandidate] = useState<any>(null)

    useEffect(() => {
        async function loadInfo() {
            try {
                const res = await fetch(`/api/exam/verify?token=${token}`)
                const json = await res.json()
                if (json.success && json.data) {
                    setCandidate(json.data)
                }
            } catch (e) {
                console.error('Gagal memuat info verifikasi:', e)
            }
        }
        if (token) loadInfo()
    }, [token])

    return (
        <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-center p-4 sm:p-6 select-none relative">
            <div className="w-full max-w-lg z-10 my-8">
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 text-center space-y-6">
                    {/* Ikon Sukses */}
                    <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                        <CheckCircle2 className="w-9 h-9" />
                    </div>

                    {/* Judul Konfirmasi */}
                    <div>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 uppercase tracking-wider">
                            Asesmen Telah Selesai
                        </span>
                        <h1 className="text-2xl font-bold text-slate-900 mt-2.5">
                            Terimakasih atas partisipasi anda!
                        </h1>
                        <p className="text-xs text-slate-500 mt-2 leading-relaxed max-w-sm mx-auto">
                            Seluruh lembar jawaban Anda telah berhasil diarsipkan dan dinilai secara otomatis di sistem kami.
                        </p>
                    </div>

                    {/* Kartu Rincian Kandidat */}
                    {candidate && (
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left space-y-2.5 text-xs">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                                    <User className="w-3.5 h-3.5 text-slate-400" /> Nama Peserta
                                </span>
                                <span className="font-bold text-slate-900">{candidate.full_name}</span>
                            </div>
                            <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                                    <Briefcase className="w-3.5 h-3.5 text-slate-400" /> Posisi Dilamar
                                </span>
                                <span className="font-bold text-slate-800">{candidate.target_position}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                                    <ShieldCheck className="w-3.5 h-3.5 text-slate-400" /> Status Sesi
                                </span>
                                <span className="font-bold text-emerald-600 bg-emerald-100/60 px-2 py-0.5 rounded-md">
                                    Resmi Ditutup (Completed)
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Info Penguncian Token */}
                    <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 text-left flex items-start gap-3">
                        <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-amber-900 leading-relaxed">
                            <strong>Tautan Ujian Dikunci:</strong> Akses token ini telah kadaluwarsa untuk mencegah pengisian ulang. Tim HR perusahaan akan meninjau laporan hasil asesmen Anda.
                        </p>
                    </div>

                    {/* Tombol Tutup Tab */}
                    <button type="button" onClick={() => window.close()}
                        className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors"
                    >
                        Tutup Halaman Ini
                    </button>
                </div>
            </div>
        </div>
    )
}