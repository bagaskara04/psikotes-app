'use client'

import React, { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  Monitor,
  Clock,
  AlertTriangle,
  Layers,
  ArrowRight,
  ShieldCheck,
  User,
  Briefcase,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ExamWelcomePage() {
  const params = useParams()
  const router = useRouter()
  const token = params?.token as string

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)
  const [agreed, setAgreed] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    async function verifyToken() {
      try {
        const res = await fetch(`/api/exam/verify?token=${token}`)
        const json = await res.json()

        if (json.success && json.data) {
          const isCompleted = json.data.candidate_sessions?.some(
            (s: any) => s.status === 'completed'
          )

          if (isCompleted) {
            router.replace(`/exam/${token}/finish`)
            return
          }
          setData(json.data)
        } else {
          setErrorMsg(json.error || 'Tautan ujian tidak valid atau telah kedaluwarsa.')
        }
      } catch (err: any) {
        setErrorMsg('Gagal menghubungkan ke server ujian.')
      } finally {
        setLoading(false)
      }
    }

    if (token) verifyToken()
  }, [token])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-center text-slate-300 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        <p className="text-sm font-medium">Memverifikasi tautan asesmen Anda...</p>
      </div>
    )
  }

  if (errorMsg || !data) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Akses Ujian Ditolak</h2>
          <p className="text-xs text-slate-500 mb-6">{errorMsg}</p>
          <p className="text-xs text-slate-400">Silakan hubungi tim HR perusahaan jika Anda merasa ini adalah kesalahan.</p>
        </div>
      </div>
    )
  }

  const sessions = data.candidate_sessions || []
  const totalDuration = sessions.reduce(
    (acc: number, s: any) => acc + (s.test_packages?.duration_minutes || 0),
    0
  )
  const totalQuestions = sessions.reduce(
    (acc: number, s: any) => acc + (s.test_packages?.question_count || 0),
    0
  )

  return (
    <div className="min-h-screen bg-[#0F172A] flex flex-col justify-center items-center p-4 sm:p-6 relative">
      <div className="w-full max-w-2xl z-10 my-8">
        {/* Brand Header */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-white text-base leading-tight">PsychoTest HR</h1>
            <p className="text-xs text-indigo-300 font-medium">Online Assessment Portal</p>
          </div>
        </div>

        {/* Card Utama */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6">
          {/* Sambutan Kandidat */}
          <div className="border-b border-slate-100 pb-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
              Konfirmasi Peserta Asesmen
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-2">
              Halo, {data.full_name}! 👋
            </h2>
            <div className="flex items-center gap-4 text-xs text-slate-500 mt-2">
              <span className="flex items-center gap-1.5 font-medium text-slate-700">
                <Briefcase className="w-4 h-4 text-slate-400" />
                Posisi: {data.target_position}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <User className="w-4 h-4 text-slate-400" />
                {data.email}
              </span>
            </div>
          </div>

          {/* Rangkaian Modul Tes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" />
                Daftar Modul Tes yang Harus Dikerjakan:
              </h3>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  {totalDuration} Menit
                </span>
                <span className="bg-slate-100 px-2.5 py-1 rounded-lg">
                  {totalQuestions} Pertanyaan
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {sessions.map((s: any, idx: number) => {
                const pkg = s.test_packages
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-slate-900 text-xs">{pkg?.title}</p>
                        <p className="text-[11px] text-slate-500">{pkg?.category}</p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded-md shrink-0">
                      ⏱️ {pkg?.duration_minutes} Menit
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Tata Tertib Ujian (Anti-Cheat) */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 space-y-2">
            <h4 className="text-xs font-bold flex items-center gap-1.5 text-amber-950">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              Tata Tertib & Petunjuk Ujian:
            </h4>
            <ul className="text-xs text-amber-900/90 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>
                <strong>Dilarang Berpindah Tab/Jendela</strong>: Sistem dilengkapi deteksi otomatis. Setiap aktivitas keluar dari layar tes akan dicatat sebagai pelanggaran ke tim HR.
              </li>
              <li>
                <strong>Timer Otomatis</strong>: Waktu berjalan terus dan tidak dapat dijeda (*pause*). Jika waktu habis, jawaban otomatis dikirimkan.
              </li>
              <li>
                <strong>Penyimpanan Otomatis</strong>: Setiap jawaban yang Anda klik langsung tersimpan aman di server secara *real-time*.
              </li>
            </ul>
          </div>

          {/* Persetujuan & Tombol Mulai */}
          <div className="space-y-4 pt-2">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-xs text-slate-600 leading-normal">
                Saya menyatakan telah membaca, memahami, dan siap mematuhi tata tertib asesmen online di atas.
              </span>
            </label>

            <Button
              disabled={!agreed}
              onClick={() => router.push(`/exam/${token}/start`)}
              className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2"
            >
              <span>Mulai Ujian Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
