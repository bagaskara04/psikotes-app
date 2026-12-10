'use client'

import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
    Clock,
    ShieldAlert,
    ChevronLeft,
    ChevronRight,
    CheckCircle,
    AlertTriangle,
    Loader2,
    Check,
    Lock,
    Maximize,
    Bookmark
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSiteDialog } from '@/components/providers/site-dialog-provider'

export default function ExamActiveRoomPage() {
    const { showAlert } = useSiteDialog()
    const params = useParams()
    const router = useRouter()
    const token = params?.token as string

    const [loading, setLoading] = useState(true)
    const [examData, setExamData] = useState<any>(null)
    const [questions, setQuestions] = useState<any[]>([])
    const [currentIdx, setCurrentIdx] = useState(0)

    // Map Jawaban
    const [answers, setAnswers] = useState<{ [qId: string]: string }>({})

    // MAP JAWABAN DISC
    const [discAnswers, setDiscAnswers] = useState<{ [qId: string]: { most?: string; least?: string } }>({})
    const [savingId, setSavingId] = useState<string | null>(null)

    // handler memilih opsi DISC
    const handleSelectDiscOption = async (questionId: string, optionId: string, type: 'most' | 'least') => {
        const current = discAnswers[questionId] || {}
        let nextMost = current.most
        let nextLeast = current.least

        if (type === 'most') {
            if (nextLeast === optionId) nextLeast = undefined
            nextMost = optionId
        } else {
            if (nextMost === optionId) nextMost = undefined
            nextLeast = optionId
        }

        const updated = { most: nextMost, least: nextLeast }
        setDiscAnswers((prev) => ({ ...prev, [questionId]: updated }))
        setSavingId(questionId)

        const currentQ = questions.find((q) => q.id === questionId)
        const matchedSession = examData?.sessions?.find(
            (s: any) => s.package_id === currentQ?.package_id
        )
        try {
            await fetch('/api/exam/answer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: matchedSession?.id || examData?.sessions?.[0]?.id,
                    question_id: questionId,
                    selected_option_id: nextMost || nextLeast, // fallback
                    selected_disc_most: nextMost || null,
                    selected_disc_least: nextLeast || null,
                }),
            })
        } catch (e) {
            console.error('Gagal auto-save jawaban DISC:', e)
        } finally {
            setTimeout(() => setSavingId(null), 600)
        }
    }

    // State soal ditandai ragu ragu
    const [flagged, setFlagged] = useState<{ [qId: string]: boolean }>({})

    // fungsi toggle anda ragu ragu
    const toggleFlagged = (questionId: string) => {
        setFlagged((prev) => ({
            ...prev,
            [questionId]: !prev[questionId]
        }))
    }

    // timer (dalam detik)
    const [timeLeft, setTimeLeft] = useState<number>(1800) // default 30 menit
    const timerRef = useRef<NodeJS.Timeout | null>(null)

    // Anti-Cheat
    const [violationCount, setViolationCount] = useState(0)
    const [showWarningModal, setShowWarningModal] = useState(false)
    const [submittingExam, setSubmittingExam] = useState(false)
    const [showConfirmModal, setShowConfirmModal] = useState(false)
    const [isLockedOut, setIsLockedOut] = useState(false)
    const lastViolationTimeRef = useRef<number>(0)

    const handleSubmitExam = async () => {
        setSubmittingExam(true)
        try {
            const res = await fetch('/api/exam/finish', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
            })

            const result = await res.json()
            if (result.success) {
                router.replace(`/exam/${token}/finish`)
            } else {
                await showAlert(result.error || 'Gagal mengirimkan ujian. Silakan coba lagi.')
                setSubmittingExam(false)
            }
        } catch (e) {
            console.error('Error submitting exam:', e)
            await showAlert('Terjadi kesalahan jaringan saat mengirim ujian.')
            setSubmittingExam(false)
        }
    }

    // inisialisasi ujian
    useEffect(() => {
        async function initExam() {
            try {
                const res = await fetch('/api/exam/start', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token }),
                })

                const json = await res.json()
                if (json.success && json.data) {
                    setExamData(json.data)
                    setQuestions(json.data.questions || [])

                    // timer sinkron dari server
                    if (typeof json.data.remaining_seconds === 'number') {
                        setTimeLeft(json.data.remaining_seconds)
                        if (json.data.remaining_seconds <= 0) {
                            await showAlert('Waktu ujian telah berakhir.')
                            handleSubmitExam()
                            return
                        }
                    } else {
                        // fallback jika durasi paket tidak ada
                        // Hitung total durasi
                        const totalMinutes = (json.data.sessions || []).reduce(
                            (acc: number, s: any) => acc + (s.test_packages?.duration_minutes || 30),
                            0
                        )
                        setTimeLeft(totalMinutes * 60)
                    }
                } else {
                    await showAlert(json.error || 'Gagal memuat soal ujian.')
                    router.replace(`/exam/${token}`)
                }
            } catch (err) {
                console.error('Error starting exam:', err)
            } finally {
                setLoading(false)
            }
        }

        if (token) initExam()
    }, [token, router, showAlert])

    // countdown timer
    useEffect(() => {
        if (loading || timeLeft <= 0) return

        timerRef.current = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timerRef.current!)
                    // Waktu habis -> auto submit langsung
                    handleSubmitExam()
                    return 0
                }
                return prev - 1
            })
        }, 1000)

        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [loading, timeLeft])

    // format timer MM::SS
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    // Masuk ke mode fullscreen
    const enterFullscreen = async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen()
            }
        } catch (err) {
            console.warn('Browser membatasi fullscreen otomatis:', err)
        } finally {
            setIsLockedOut(false)
            setShowWarningModal(false)
        }
    }

    // Deteksi pindah tab
    const recordViolation = useCallback(async () => {
        if (submittingExam) return

        const now = Date.now()
        // Cegah penghitungan ganda jika event blur dan visibilitychange terpicu bersamaan
        if (now - lastViolationTimeRef.current < 1500) return
        lastViolationTimeRef.current = now

        setViolationCount((prev) => {
            const nextCount = prev + 1

            if (nextCount >= 3) {
                setIsLockedOut(true)
            }
            return nextCount
        })
        setShowWarningModal(true)

        // kirim catatan pelanggaran ke backend
        try {
            await fetch('/api/exam/tab-switch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
            })
        } catch (e) {
            console.error('Gagal mencatat pelanggaran tab:', e)
        }
    }, [token, submittingExam])

    // Listener deteksi pindah tab, minimize window, dan keluar fullscreen
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                recordViolation()
            }
        }

        const handleWindowBlur = () => {
            recordViolation()
        }

        const handleFullscreenChange = () => {
            if (violationCount >= 3 && !document.fullscreenElement) {
                setIsLockedOut(true)
            }
        }

        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault()
        }

        const handleClipboard = (e: ClipboardEvent) => {
            e.preventDefault()
        }

        const handleKeyDown = (e: KeyboardEvent) => {
            if (
                (e.ctrlKey && ['c', 'v', 'x', 'u', 'a'].includes(e.key.toLowerCase())) || e.key === 'F12' ||
                (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(e.key.toLowerCase()))
            ) {
                e.preventDefault()
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        window.addEventListener('blur', handleWindowBlur)
        document.addEventListener('fullscreenchange', handleFullscreenChange)
        document.addEventListener('contextmenu', handleContextMenu)
        document.addEventListener('copy', handleClipboard)
        document.addEventListener('cut', handleClipboard)
        document.addEventListener('paste', handleClipboard)
        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            window.removeEventListener('blur', handleWindowBlur)
            document.removeEventListener('fullscreenchange', handleFullscreenChange)
            document.removeEventListener('contextmenu', handleContextMenu)
            document.removeEventListener('copy', handleClipboard)
            document.removeEventListener('cut', handleClipboard)
            document.removeEventListener('paste', handleClipboard)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [recordViolation, violationCount])

    // auto save
    const handleSelectOption = async (questionId: string, optionId: string) => {
        // update local
        setAnswers((prev) => ({ ...prev, [questionId]: optionId }))
        setSavingId(questionId)

        // cari session
        const currentQ = questions.find((q) => q.id === questionId)
        const matchedSession = examData?.sessions?.find(
            (s: any) => s.package_id === currentQ?.package_id
        )

        try {
            await fetch('/api/exam/answer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: matchedSession?.id || examData?.sessions?.[0]?.id,
                    question_id: questionId,
                    option_id: optionId,
                }),
            })
        } catch (e) {
            console.error('Gagal auto-save jawaban:', e)
        } finally {
            setTimeout(() => setSavingId(null), 600)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-slate-300 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                <p className="text-sm font-medium">Menyiapkan lembar soal ujian Anda...</p>
            </div>
        )
    }

    const currentQ = questions[currentIdx]
    const totalQuestions = questions.length

    // helper apakah suaru soal sudah dijawab
    const checkIsAnswered = (q: any) => {
        if (!q) return false
        const isDisc = q.question_type === 'disc' || q.question_options?.some((o: any) => !!o.disc_category)
        if (isDisc) {
            const da = discAnswers[q.id]
            return Boolean(da?.most && da?.least) //wajib pilih most dan least
        }
        return Boolean(answers[q.id])
    }

    const answeredCount = questions.filter((q) => checkIsAnswered(q)).length
    const isCurrentQDisc = Boolean(
        currentQ?.question_type === 'disc' ||
        currentQ?.question_options?.some((o: any) => !!o.disc_category)
    )

    const isTimeCritical = timeLeft < 300

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between select-none">
            {/* Top Header Bar */}
            <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 px-4 sm:px-8 py-3.5">
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                    <div>
                        <h1 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                            {examData?.candidate?.full_name}
                        </h1>
                        <p className="text-[11px] text-slate-500">
                            Posisi: {examData?.candidate?.target_position}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Auto save Indicator */}
                        {savingId && (
                            <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md animate-pulse hidden sm:inline">
                                Menyimpan...
                            </span>
                        )}

                        {/* countdown timer */}
                        <div
                            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono font-bold text-sm sm:text-base shadow-sm ${isTimeCritical
                                ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
                                : 'bg-slate-900 border-slate-800 text-white'
                                }`}
                        >
                            <Clock className={`w-4 h-4 ${isTimeCritical ? 'text-rose-600' : 'text-indigo-400'}`} />
                            <span>{formatTime(timeLeft)}</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* AREA UTAMA (SOAL & NAVIGASI) */}
            <main className="max-w-7xl mx-auto w-full p-4 sm:p-8 flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Kolom Kiri: Butir Soal dan Pilihan Jawaban */}
                <div className="lg:col-span-3 space-y-6">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm min-h-[420px] flex flex-col justify-between select-none">
                        {currentQ ? (
                            <div>
                                {/* Header Nomor Soal */}
                                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                                    <div className="flex items-center gap-2">
                                        <span className="px-3 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-xs">
                                            Soal #{currentIdx + 1}
                                        </span>
                                        <span className="text-xs text-slate-400">
                                            dari {totalQuestions} pertanyaan
                                        </span>
                                    </div>

                                    <span className="text-xs text-slate-500 font-medium">
                                        {checkIsAnswered(currentQ) ? (
                                            <span className="text-emerald-600 font-bold flex items-center gap-1">
                                                <Check className="w-3.5 h-3.5" /> Sudah Terjawab Lengkap
                                            </span>
                                        ) : isCurrentQDisc ? (
                                            <span className="text-amber-600 font-medium text-[11px]">
                                                {discAnswers[currentQ.id]?.most && !discAnswers[currentQ.id]?.least ? 'Pilih 1 pernyataan Kurang (K)' : !discAnswers[currentQ.id]?.most && discAnswers[currentQ.id]?.least ? 'Pilih 1 pertanyaan Paling (P)' : 'Pilih 1 Paling (P) & 1 Kurang (K)'}
                                            </span>
                                        ) : (
                                            'Belum Terjawab'
                                        )}
                                    </span>
                                </div>

                                {/* Teks Pertanyaan */}
                                <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed mb-4 whitespace-pre-wrap">
                                    {currentQ.question_text || (isCurrentQDisc ? 'Pilihlah satu pernyataan yang PALING menggambarkan diri Anda (P), dan satu pernyataan yang PALING KURANG menggambarkan diri Anda (K).' : '')}
                                </p>

                                {/* Gambar lampiran jika ada */}
                                {currentQ.image_url && (
                                    <div className="mb-6">
                                        <img
                                            src={currentQ.image_url}
                                            alt="Gambar Soal"
                                            className="max-h-64 rounded-xl border border-slate-200 object-contain mx-auto"
                                        />
                                    </div>
                                )}

                                {/* JIKA SOAL DISC: TAMPILKAN TABEL PALING (P) & KURANG (K) */}
                                {isCurrentQDisc ? (
                                    <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                                        <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-700">
                                            <span className="flex-1">Karakter / Pernyataan Gambaran Diri</span>
                                            <div className="flex items-center gap-6 text-center shrink-0 pr-2">
                                                <span className="w-14 text-indigo-700 bg-indigo-50 py-1 rounded-lg border border-indigo-200">
                                                    P (Paling)
                                                </span>
                                                <span className="w-14 text-rose-700 bg-rose-50 py-1 rounded-lg border border-rose-200">
                                                    K (Kurang)
                                                </span>
                                            </div>
                                        </div>
                                        <div className="divide-y divide-slate-100">
                                            {currentQ.question_options?.map((opt: any) => {
                                                const currentSelection = discAnswers[currentQ.id] || {}
                                                const isMost = currentSelection.most === opt.id
                                                const isLeast = currentSelection.least === opt.id

                                                return (
                                                    <div key={opt.id}
                                                        className={`p-4 flex items-center justify-between gap-4 transition-colors ${isMost ? 'bg-indigo-50/50' : isLeast ? 'bg-rose-50/50' : 'hover:bg-slate-50/50'
                                                            }`}>
                                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                                            <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                                                                {opt.option_label}
                                                            </span>
                                                            <span className="text-sm text-slate-800 font-medium leading-snug">
                                                                {opt.option_text}
                                                            </span>
                                                        </div>

                                                        {/* Radio P & K */}
                                                        <div className="flex items-center gap-6 shrink-0 pr-2">
                                                            {/* Tombol P (Paling) */}
                                                            <button type="button" onClick={() => handleSelectDiscOption(currentQ.id, opt.id, 'most')}
                                                                className={`w-14 h-9 rounded-xl font-bold text-xs flex items-center justify-center transition-all border ${isMost ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/20'
                                                                    : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/40'
                                                                    }`}
                                                            >
                                                                {isMost ? <Check className="w-4 h-4" /> : 'P'}
                                                            </button>
                                                            {/* Tombol K (Kurang) */}
                                                            <button type="button"
                                                                onClick={() => handleSelectDiscOption(currentQ.id, opt.id, 'least')}
                                                                className={`w-14 h-9 rounded-xl font-bold text-xs flex items-center justify-center transition-all border ${isLeast ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-500/20'
                                                                    : 'bg-white border-slate-200 text-slate-600 hover:border-rose-300 hover:bg-rose-50/40'
                                                                    }`}
                                                            >
                                                                {isLeast ? <Check className="w-4 h-4" /> : 'K'}
                                                            </button>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {currentQ.question_options?.map((opt: any) => {
                                            const isSelected = answers[currentQ.id] === opt.id

                                            return (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => handleSelectOption(currentQ.id, opt.id)}
                                                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-4 ${isSelected
                                                        ? 'border-indigo-600 bg-indigo-50/60 shadow-sm shadow-indigo-500/10'
                                                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white'
                                                        }`}
                                                >
                                                    <div
                                                        className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 border transition-colors ${isSelected
                                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                                            : 'bg-slate-100 text-slate-700 border-slate-200'
                                                            }`}
                                                    >
                                                        {opt.option_label}
                                                    </div>
                                                    <span
                                                        className={`text-sm ${isSelected ? 'font-semibold text-indigo-950' : 'text-slate-800'
                                                            }`}
                                                    >
                                                        {opt.option_text}
                                                    </span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}

                                {/* Pilihan Opsi Jawaban */}

                            </div>
                        ) : (
                            <div className="text-center py-12 text-slate-400">Tidak ada soal untuk nomor ini.</div>
                        )}

                        {/* Tombol navigasi bawah */}
                        <div className="flex items-center justify-between border-t border-slate-100 pt-6 mt-8 flex-wrap gap-3">
                            <Button
                                variant="outline"
                                disabled={currentIdx === 0}
                                onClick={() => setCurrentIdx((prev) => prev - 1)}
                                className="rounded-xl text-xs font-semibold px-4 py-2.5 flex items-center gap-1.5"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Sebelumnya</span>
                            </Button>

                            {currentQ && (
                                <button type="button"
                                    onClick={() => toggleFlagged(currentQ.id)}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${flagged[currentQ.id] ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-sm shadow-amber-400/20' : 'bg-amber-50/70 text-amber-700 border-amber-200 hover:bg-amber-100/70'
                                        }`}
                                >
                                    <Bookmark className={`w-3.5 h-3.5 ${flagged[currentQ.id] ? 'fill-amber-950' : ''}`} />
                                    <span>{flagged[currentQ.id] ? 'Ditandai Ragu-Ragu' : 'Tandai Ragu-Ragu'}</span>
                                </button>
                            )}

                            <div className="flex items-center gap-2">
                                {currentIdx < totalQuestions - 1 ? (
                                    <Button
                                        onClick={() => setCurrentIdx((prev) => prev + 1)}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold px-5 py-2.5 flex items-center gap-1.5 shadow-sm shadow-indigo-600/20"
                                    >
                                        <span>Selanjutnya</span>
                                        <ChevronRight className="w-4 h-4" />
                                    </Button>
                                ) : (
                                    <Button
                                        onClick={() => setShowConfirmModal(true)}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold px-6 py-2.5 shadow-sm shadow-emerald-600/20"
                                    >
                                        Selesaikan Ujian
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Kolom Kanan: Navigasi Nomor Soal */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm sticky top-24 space-y-5">
                        <div>
                            <h3 className="font-bold text-slate-900 text-sm">Navigasi Soal</h3>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                                Terjawab {answeredCount} dari {totalQuestions} soal
                            </p>
                        </div>

                        {/* Grid Tombol Nomor Soal */}
                        <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-4 gap-2">
                            {questions.map((q, idx) => {
                                const isAnswered = checkIsAnswered(q)
                                const isFlagged = !!flagged[q.id]
                                const isCurrent = currentIdx === idx

                                // warna nomor soal: kuning(ragu), hijau (dijawab), abu (kosong/belum dijawab)

                                let btnColor = 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                if (isFlagged) {
                                    btnColor = 'bg-amber-400 text-amber-950 font-black shadow-xs'
                                } else if (isAnswered) {
                                    btnColor = 'bg-emerald-500 text-white font-bold'
                                }

                                if (isCurrent) {
                                    btnColor += ' ring-2 ring-indigo-600 ring-offset-2'
                                }

                                return (
                                    <button
                                        key={q.id}
                                        onClick={() => setCurrentIdx(idx)}
                                        className={`h-10 rounded-xl font-bold text-xs flex items-center justify-center transition-all relative ${btnColor}`}
                                    >
                                        <span>{idx + 1}</span>
                                        {/* Titik kecil sudah dijawab tapi ditandai ragu ragu */}
                                        {isFlagged && isAnswered && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 absolute top-1.5 right-1.5" />
                                        )}
                                    </button>
                                )
                            })}
                        </div>

                        {/* Legenda Warna */}
                        <div className="pt-4 border-t border-slate-100 space-y-2 text-[11px] text-slate-500 font-medium">
                            <div className="flex items-center gap-2">
                                <span className="w-3.5 h-3.5 rounded bg-emerald-500 shrink-0" />
                                <span>Sudah Dijawab</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-3.5 h-3.5 rounded-md bg-amber-400 shrink-0" />
                                <span>Ragu-Ragu</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-3.5 h-3.5 rounded-md bg-slate-100 border border-slate-200 shrink-0"></span>
                                <span>Belum Dijawab</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-3.5 h-3.5 rounded-md bg-white border-2 border-indigo-600 shrink-0" />
                                <span>Sedang Dikerjakan</span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Modal Peringatan Anti-Cheat */}
            {showWarningModal && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-rose-200 text-center animate-in fade-in zoom-in-95 duration-200">
                        <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 animate-pulse">
                            <ShieldAlert className="w-9 h-9" />
                        </div>

                        {violationCount >= 3 ? (
                            <>
                                <span className="text-[11px] font-extrabold text-white bg-rose-600 px-3 py-1 rounded-full uppercase tracking-wider">
                                    Batas Toleransi Habis ({violationCount}/3)
                                </span>

                                <h3 className="text-xl font-bold text-slate-900 mt-3">
                                    Peringatan Keras Integritas!
                                </h3>

                                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                                    Anda telah terdeteksi meninggalkan halaman ujian sebanyak <strong>{violationCount} kali</strong> (melebihi batas toleransi 3 kali).
                                    Seluruh catatan pelanggaran ini telah terekam permanen untuk ditinjau oleh tim HR.
                                    Anda tetap dapat menyelesaikan seluruh soal hingga selesai, namun mohon untuk <strong>tidak berpindah tab lagi</strong>.
                                </p>

                                <Button
                                    onClick={enterFullscreen}
                                    className="mt-6 w-full bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold py-3 h-auto flex items-center justify-center gap-2"
                                >
                                    <Maximize className="w-4 h-4" />
                                    Kunci Layar Penuh & Lanjut Mengerjakan
                                </Button>
                            </>
                        ) : (
                            <>
                                <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 uppercase tracking-wider">
                                    Peringatan Integritas ({violationCount}/3)
                                </span>

                                <h3 className="text-xl font-bold text-slate-900 mt-3">
                                    Anda Terdeteksi Keluar Halaman!
                                </h3>

                                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                                    Sistem mendeteksi Anda berpindah tab atau meminimalkan jendela ujian.
                                    Ini adalah <strong>peringatan ke-{violationCount} dari maksimal 3 kali toleransi</strong>.
                                    Catatan ini terekam di sistem rekrutmen. Mohon tetap berada di lembar ujian sampai selesai.
                                </p>

                                <Button
                                    onClick={() => setShowWarningModal(false)}
                                    className="mt-6 w-full bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold py-3 h-auto"
                                >
                                    Saya Mengerti & Kembali ke Ujian
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* layar terkunci jika melanggar >=3 kali */}
            {isLockedOut && (
                <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
                    <div className="w-20 h-20 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-rose-950/40">
                        <Lock className="w-10 h-10 animate-pulse" />
                    </div>

                    <span className="text-xs font-bold text-rose-400 bg-rose-950/60 border border-rose-800/60 px-3.5 py-1 rounded-full uppercase tracking-wider mb-3">
                        Akses Ujian Dibekukan (3/3 Pelanggaran)
                    </span>

                    <h2 className="text-2xl font-extrabold text-white mb-2">
                        Layar Ujian Terkunci!
                    </h2>

                    <p className="text-sm text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
                        Anda telah mencapai batas toleransi 3 kali keluar halaman. Seluruh lembar soal dibekukan untuk menjaga integritas tes.
                        Waktu ujian tetap berjalan. Klik tombol di bawah untuk mengunci kembali ke <strong>Layar Penuh (Fullscreen)</strong>.
                    </p>
                    <Button
                        onClick={enterFullscreen}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold px-8 py-3.5 h-auto flex items-center gap-2 shadow-lg shadow-indigo-600/30"
                    >
                        <Maximize className="w-4 h-4" />
                        Buka Kunci & Kembali ke Layar Penuh
                    </Button>
                </div>
            )}

            {/* Modal Konfirmasi Selesai Ujian */}
            {showConfirmModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 text-center animate-in fade-in zoom-in-95 duration-200">
                        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                            <CheckCircle className="w-8 h-8" />
                        </div>

                        <h3 className="text-lg font-bold text-slate-900">
                            Selesaikan Asesmen Sekarang?
                        </h3>

                        {/* Rekap Status Pengerjaan */}
                        <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-left space-y-1.5">
                            <div className="flex justify-between">
                                <span className="text-slate-500">
                                    Soal Terjawab Mantap:
                                </span>
                                <strong className="text-emerald-700">
                                    {questions.filter((q) => checkIsAnswered(q) && !flagged[q.id]).length} Soal
                                </strong>
                            </div>
                            {Object.values(flagged).filter(Boolean).length > 0 && (
                                <div className="flex justify-between text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                                    <span>Masih Ragu-Ragu:</span>
                                    <span>{Object.values(flagged).filter(Boolean).length} Soal</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-slate-500">
                                    Belum Terjawab:
                                </span>
                                <strong className={totalQuestions - answeredCount > 0 ? 'text-rose-600' : 'text-slate-700'}>
                                    {totalQuestions - answeredCount} Soal
                                </strong>
                            </div>
                        </div>

                        <p className="text-[11px] text-slate-400 mt-2.5 leading-relaxed">
                            Setelah dikirim, lembar ujian akan terkunci permanen dan dinilai oleh sistem.
                        </p>

                        {/* Tombol Aksi Submit & Batal */}
                        <div className="flex items-center gap-3 mt-6">
                            <Button
                                variant="outline"
                                disabled={submittingExam}
                                onClick={() => setShowConfirmModal(false)}
                                className="flex-1 rounded-xl text-xs"
                            >
                                Periksa Lagi
                            </Button>
                            <Button
                                disabled={submittingExam}
                                onClick={handleSubmitExam}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold"
                            >
                                {submittingExam ? 'Mengirim...' : 'Ya, Kirim Sekarang'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
