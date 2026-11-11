'use client'

import React, { useState, useEffect } from 'react'
import {
    PlayCircle,
    Clock,
    AlertTriangle,
    CheckCircle2,
    HelpCircle,
    RotateCcw,
    Sparkles,
    Layers,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'

interface QuestionOption {
    id: string
    option_label: string
    option_text: string
    score_weight?: number
    disc_category?: string | null
}

interface QuestionItem {
    id: string
    question_order: number
    question_text: string
    question_type: string
    question_options: QuestionOption[]
}

interface ModalPreviewExamProps {
    packageId: string
    packageTitle: string
    packageCategory: string
    durationMinutes: number
    questions: QuestionItem[]
}

export function ModalPreviewExam({
    packageId,
    packageTitle,
    packageCategory,
    durationMinutes,
    questions,
}: ModalPreviewExamProps) {
    const [open, setOpen] = useState(false)
    const [currentIndex, setCurrentIndex] = useState(0)
    const [answers, setAnswers] = useState<Record<string, any>>({})
    const [timeLeft, setTimeLeft] = useState(durationMinutes * 60)
    const [isFinished, setIsFinished] = useState(false)
    const [simulatedScore, setSimulatedScore] = useState<number | null>(null)

    const isDISC = packageCategory.toLowerCase().includes('kepribadian')

    // reset state saat modal dibuka
    useEffect(() => {
        if (open) {
            setCurrentIndex(0)
            setAnswers({})
            setTimeLeft(durationMinutes * 60)
            setIsFinished(false)
            setSimulatedScore(null)
        }
    }, [open, durationMinutes])

    // timer simulasi
    useEffect(() => {
        if (!open || isFinished || timeLeft <= 0) return
        const timer = setInterval(() => {
            setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
        }, 1000)
        return () => clearInterval(timer)
    }, [open, isFinished, timeLeft])

    const formatTimer = (sec: number) => {
        const m = Math.floor(sec / 60)
        const s = sec % 60
        return `${m.toString().padStart(2, '0')}${s.toString().padStart(2, '0')}`
    }

    const currentQ = questions[currentIndex]

    // tangani jawab simulasi
    const handleSelectOption = (questionId: string, optionId: string) => {
        setAnswers((prev) => ({ ...prev, [questionId]: optionId }))
    }

    const handleSelectDISC = (questionId: string, type: 'most' | 'least', discCat: string) => {
        setAnswers((prev) => {
            const cur = prev[questionId] || {}
            return {
                ...prev,
                [questionId]: { ...cur, [type]: discCat },
            }
        })
    }

    // selesaikan simulasi dan hitung skor
    const handleFinishSimulation = () => {
        if (!isDISC) {
            let correct = 0
            questions.forEach((q) => {
                const selectedOptId = answers[q.id]
                const opt = q.question_options.find((o) => o.id === selectedOptId)
                if (opt && (opt.score_weight || 0) > 0) {
                    correct++
                }
            })
            const score = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0
            setSimulatedScore(score)
        }
        setIsFinished(true)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline"
                    className="border-indigo-200 text-indigo-600 hover:bg-indigo-50 font-medium text-xs rounded-xl px-3 py-2 flex items-center gap-1.5 shrink-0 shadow-sm">
                    <PlayCircle className="w-4 h-4 text-indigo-600" />
                    <span>Uji Coba Tes (Sandbox)</span>
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-3xl bg-white rounded-3xl p-6 sm:p-8 max-h-[90vh] flex flex-col overflow-hidden">
                <DialogHeader className="border-b border-slate-100 pb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px] border border-amber-200 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3" />
                                    Sandbox Preview
                                </span>
                            </div>
                            <DialogTitle className="text-lg font-bold text-slate-900">
                                Simulasi Ujian: {packageTitle}
                            </DialogTitle>
                        </div>

                        {/* Timer Simulasi */}
                        {!isFinished && (
                            <div className="flex items-center gap-2 bg-slate-900 text-white px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold shrink-0 self-start sm:self-auto">
                                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                                <span>{formatTimer(timeLeft)}</span>
                            </div>
                        )}
                    </div>
                </DialogHeader>
                {questions.length === 0 ? (
                    <div className="py-12 text-center text-slate-500 text-sm">
                        Modul ini belum memiliki butir soal. Tambahkan atau import soal dahulu untuk simulasi.
                    </div>
                ) : isFinished ? (
                    /* Tampilan selesai simulasi */
                    <div className="py-10 text-center space-y-4">
                        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                            <CheckCircle2 className="w-8 h-8" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-900">Uji Coba Selesai!</h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Alur pengerjaan dan tampilan ujian dari sisi kandidat berjalan lancar.
                            </p>
                        </div>

                        {!isDISC && simulatedScore !== null && (
                            <div className="p-4 bg-slate-50 rounded-2xl max-w-xs mx-auto border border-slate-200">
                                <p className="text-xs text-slate-500 font-medium">Skor Kognitif Simulasi</p>
                                <p className="text-3xl font-extrabold text-indigo-600 mt-1">{simulatedScore} / 100</p>
                            </div>
                        )}

                        <div className="pt-4 flex justify-center gap-3">
                            <Button variant="outline"
                                onClick={() => {
                                    setIsFinished(false)
                                    setAnswers({})
                                    setTimeLeft(durationMinutes * 60)
                                    setCurrentIndex(0)
                                }}
                                className="rounded-xl text-xs flex items-center gap-1.5"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Ulangi Simulasi</span>
                            </Button>
                            <Button
                                onClick={() => setOpen(false)}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold px-5"
                            >
                                Tutup Sandbox
                            </Button>
                        </div>
                    </div>
                ) : (
                    //  Area soal aktif 
                    <div className="flex-1 overflow-y-auto py-4 space-y-6">
                        {/* Navigasi Nomor Soal Cepat */}
                        <div className="flex items-center gap-1.5 flex-wrap pb-2 border-b border-slate-100">
                            {questions.map((_, idx) => {
                                const qId = questions[idx].id
                                const isAnswered = isDISC
                                    ? answers[qId]?.most && answers[qId]?.least
                                    : !!answers[qId]

                                return (
                                    <button
                                        key={idx}
                                        onClick={() => setCurrentIndex(idx)}
                                        className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors ${currentIndex === idx
                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                : isAnswered
                                                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                                                    : 'bg-slate-100 text-slate-600 hover: bg-slate-200'
                                            }`}
                                    >
                                        {idx + 1}
                                    </button>
                                )
                            })}
                        </div>

                        {/* Butir soal terpilih */}
                        {currentQ && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                                    <span>SOAL NOMOR {currentIndex + 1} DARI {questions.length}</span>
                                    <span className="text-indigo-600 font-semibold">{packageCategory}</span>
                                </div>
                                <p className="text-sm sm:text-base font-semibold text-slate-800 leading-relaxed">
                                    {currentQ.question_text}
                                </p>

                                {/* Opsi multiple choice */}
                                {!isDISC ? (
                                    <div className="space-y-2.5 pt-2">
                                        {currentQ.question_options.map((opt) => {
                                            const isSelected = answers[currentQ.id] === opt.id
                                            return (
                                                <div
                                                    key={opt.id}
                                                    onClick={() => handleSelectOption(currentQ.id, opt.id)}
                                                    className={`p-3.5 rounded-xl border text-xs font-medium cursor-pointer transition-all flex items-center gap-3 ${isSelected ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                                                        }`}
                                                >
                                                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                                                        }`}>
                                                        {opt.option_label}
                                                    </span>
                                                    <span>{opt.option_text}</span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                ) : (
                                    // opsi disc matrix
                                    <div className="space-y-2.5 pt-2">
                                        <p>
                                            Pilih satu pernyataan yang paling menggambarkan dan satu yang paling kurang menggambarkan
                                        </p>
                                        <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                                            {currentQ.question_options.map((opt) => {
                                                const mostSelected = answers[currentQ.id]?.most === opt.disc_category
                                                const leastSelected = answers[currentQ.id]?.least === opt.disc_category

                                                return (
                                                    <div
                                                        key={opt.id}
                                                        className="p-3 text-xs flex items-center justify-between gap-3 bg-white"
                                                    >
                                                        <span className="text-slate-700 font-medium flex-1">
                                                            {opt.option_text}
                                                        </span>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <button
                                                                onClick={() =>
                                                                    handleSelectDISC(currentQ.id, 'most', opt.disc_category || '')
                                                                }
                                                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${mostSelected
                                                                        ? 'bg-emerald-600 text-white shadow-sm'
                                                                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                                                    }`}
                                                            >
                                                                Paling
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    handleSelectDISC(currentQ.id, 'least', opt.disc_category || '')
                                                                }
                                                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${leastSelected
                                                                        ? 'bg-rose-600 text-white shadow-sm'
                                                                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                                                    }`}
                                                            >
                                                                Kurang
                                                            </button>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
                {/* Footer Navigasi Soal */}
                {!isFinished && questions.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
                        <Button
                            variant="outline"
                            disabled={currentIndex === 0}
                            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                            className="rounded-xl text-xs"
                        >
                            &larr; Soal Sebelumnya
                        </Button>
                        {currentIndex === questions.length - 1 ? (
                            <Button
                                onClick={handleFinishSimulation}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold px-4"
                            >
                                Selesaikan Simulasi
                            </Button>
                        ) : (
                            <Button
                                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold"
                            >
                                Soal Berikutnya &rarr;
                            </Button>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}