'use client'

import React, { useState, useRef } from 'react'
import {
    FileSpreadsheet,
    Upload,
    Download,
    AlertCircle,
    CheckCircle2,
    Loader2,
    HelpCircle,
    X,
} from 'lucide-react'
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

interface ParsedQuestion {
    question_text: string
    question_type: string
    options: {
        option_label: string
        option_text: string
        score_weight: number
        disc_category?: string | null
    }[]
}

interface ModalImportQuestionsProps {
    packageId: string
    packageCategory: string
    onSuccess: () => void
}

export function ModalImportQuestions({
    packageId,
    packageCategory,
    onSuccess,
}: ModalImportQuestionsProps) {
    const [open, setOpen] = useState(false)
    const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestion[]>([])
    const [fileName, setFileName] = useState<string | null>(null)
    const [errorMsg, setErrorMsg] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const isDISC = packageCategory.toLowerCase().includes('kepribadian')

    // fungsi download template csv
    const handleDownloadTemplate = () => {
        let csvContent = ''
        if (isDISC) {
            csvContent =
                'Pertanyaan,Opsi A,Opsi B,Opsi C,Opsi D,Kategori DISC (A B C D)\n' +
                '"Saat berada dalam tim kerja, saya cenderung:","Mengambil inisiatif memimpin dan mengarahkan target","Menghidupkan suasana dan menyemangati tim","Mendengarkan dan menjaga kekompakan dengan sabar","Menganalisis data dan memastikan ketepatan aturan","D,I,S,C"\n' +
                '"Ketika menghadapi masalah mendesak:","Langsung bertindak mengambil keputusan cepat","Mengajak orang lain mendiskusikan ide bersama","Menenangkan situasi dan bertindak teratur","Meneliti risiko dan fakta sebelum mengambil langkah","D,I,S,C"'
        } else {
            csvContent =
                'Pertanyaan,Opsi A,Opsi B,Opsi C,Opsi D,Kunci Jawaban\n' +
                '"2, 4, 8, 16, ... Berapakah angka berikutnya?","24","30","32","64","C"\n' +
                '"Sinonim dari kata \'AKURAT\' adalah:","Tepat","Cepat","Rapi","Luas","A"\n' +
                '"Lawan kata (Antonim) dari kata \'PASIF\' adalah:","Dinamis","Aktif","Agresif","Reaktif","B"'
        }
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `template_soal_${packageCategory.toLowerCase().replace(/\s+/g, '_')}.csv`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }

    // parser csv yang mendukung pemisah koma maupun titik koma
    const parseCSVLine = (line: string, delimiter: string): string[] => {
        const result: string[] = []
        let cur = ''
        let inQuotes = false

        for (let i =0; i < line.length; i++) {
            const char = line[i]
            if (char === '"' || char === "'") {
                inQuotes = !inQuotes
            } else if (char === delimiter && !inQuotes) {
                result.push(cur.trim())
                cur =''
            } else {
                cur += char
            }
        }
        result.push(cur.trim())
        return result.map((col) => col.replace(/^["']|["']$/g, '').trim())
    }

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        setErrorMsg(null)
        const file = e.target.files?.[0]
        if (!file) return

        setFileName(file.name)
        const reader = new FileReader()

        reader.onload = (event) => {
            try {
                const text = event.target?.result as string
                if (!text) {
                    setErrorMsg('File kosong atau tidak dapat dibaca')
                    return
                }

                const lines = text
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .filter((l) => l.length > 0)

                if (lines.length < 2) {
                    setErrorMsg('File minimal harus berisi header dan minimal 1 butir soal.')
                    return
                }

                // deteksi delimiter
                const header = lines[0]
                const delimiter = header.includes(';') ? ';' : ','

                const parsed: ParsedQuestion[] = []

                for (let i = 1; i < lines.length; i++) {
                    const cols = parseCSVLine(lines[i], delimiter)
                    if (cols.length < 3) continue

                    const questionText = cols[0]
                    const optA = cols[1] || ''
                    const optB = cols[2] || ''
                    const optC = cols[3] || ''
                    const optD = cols[4] || ''
                    const keyOrDisc = cols[5] || ''

                    if (!questionText || (!optA && !optB)) continue

                    if (isDISC) {
                        // Format DISC
                        const discCats = keyOrDisc ? keyOrDisc.split(/[,;]/).map((c) => c.trim().toUpperCase()) : ['D', 'I', 'S', 'C']
                        parsed.push({
                            question_text: questionText,
                            question_type: 'disc_matrix',
                            options: [
                                {option_label: 'A', option_text: optA, score_weight: 0, disc_category: discCats[0] || 'D'},
                                { option_label: 'B', option_text: optB, score_weight: 0, disc_category: discCats[1] || 'I' },
                                { option_label: 'C', option_text: optC, score_weight: 0, disc_category: discCats[2] || 'S' },
                                { option_label: 'D', option_text: optD, score_weight: 0, disc_category: discCats[3] || 'C' },
                            ].filter((o) => o.option_text.length > 0),
                        })
                    } else {
                        // format multiple choice kognitif
                        const correctKey = keyOrDisc.trim().toUpperCase()
                        parsed.push({
                            question_text: questionText,
                            question_type: 'multiple_choice',
                            options: [
                                { option_label: 'A', option_text: optA, score_weight: correctKey === 'A' ? 1 : 0 },
                                { option_label: 'B', option_text: optB, score_weight: correctKey === 'B' ? 1 : 0 },
                                { option_label: 'C', option_text: optC, score_weight: correctKey === 'C' ? 1 : 0 },
                                { option_label: 'D', option_text: optD, score_weight: correctKey === 'D' ? 1 : 0 },
                            ].filter((o) => o.option_text.length > 0),
                        })
                    }
                }

                if (parsed.length === 0) {
                    setErrorMsg('Tidak ditemukan format soal yang valid di file CSV tersebut.')
                    return
                }

                setParsedQuestions(parsed)
            } catch (err: any) {
                setErrorMsg('Gagal membaca file CSV: ' + err.message)
            }
        }

        reader.readAsText(file)
    }

    // simpan soal ke db
    const handleSaveBulk = async () => {
        if (parsedQuestions.length === 0) return
        setLoading(true)
        setErrorMsg(null)

        try {
            const res = await fetch(`/api/packages/${packageId}/questions/bulk`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    questions: parsedQuestions
                })
            })

            const json = await res.json()

            if (!json.success) {
                throw new Error(json.error || 'Gagal menyimpan soal.')
            }

            onSuccess()
            setOpen(false)
            setParsedQuestions([])
            setFileName(null)
        } catch (err: any) {
            setErrorMsg(err.message)
        } finally { 
            setLoading(false)
        }
    }

    const handleReset = () => {
        setParsedQuestions([])
        setFileName(null)
        setErrorMsg(null)
        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-100 font-medium text-sm rounded-xl px-4 py-2.5 flex items-center gap-2 shadow-sm shrink-0">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span>Import CSV/Excel</span>
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-2xl bg-white rounded-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
                <DialogHeader>
                    <div className="flex items-center gap-3 mb-1">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            < FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                            <DialogTitle className="text-xl font-bold text-slate-900">
                                Import Butir Soal Massal
                            </DialogTitle>
                            <DialogDescription className="text-xs text-slate-500">
                                Unggah puluhan soal sekaligu menggunakan format CSV atau Excel.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-5 my-3">
                    {/* Step 1 Download Templete */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                            <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                                <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                                Format File Sesuai Modul ({packageCategory})
                            </p>
                            <p className="text-[11px] text-slate-500">
                                Gunakan template standar agar kolom pertanyaan dan kunci jawaban terbaca sempurna.
                            </p>
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplate} className="bg-white hover:bg-slate-50 border-slate-200 text-indigo-600 font-medium text-xs rounded-xl flex items-center gap-1.5 shrink-0">
                            <Download className="w-3.5 h-3.5" />
                            <span>Download Template</span>
                        </Button>
                    </div>

                    {/* Step 2: Upload Area */}
                    {parsedQuestions.length === 0 ? (
                        <div onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/30 transition-all rounded-2xl p-8 text-center cursor-pointer flex flex-col items-center justify-center gap-3"
                        >
                            <input 
                                ref={fileInputRef}
                                type="file"
                                accept=".csv, text/csv"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                            <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner">
                                <Upload className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-slate-800">
                                    Klik untuk Memilih File CSV
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Mendukung file .csv (Pemisah kome atau titik koma)
                                </p>
                            </div>
                        </div>
                    ) : (
                        // Step 3: Preview Data
                        <div className="space-y-3">
                            <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span className="text-xs font-semibold text-emerald-900">
                                        {fileName} ({parsedQuestions.length} butir soal siap dilapor)
                                    </span>
                                </div>
                                <button
                                    onClick={handleReset}
                                    className="text-xs font-medium text-slate-500 hover:text-red-600 flex items-center gap-1 transition-colors"
                                >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Ganti File</span>
                                </button>
                            </div>

                            {/* Tabel Preview */}
                            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-100 text-slate-600 border-b border-slate-200 font-semibold sticky top-0">
                                        <tr>
                                            <th className="p-2.5 w-12 text-center">No</th>
                                            <th className="p-2.5">Pertanyaan</th>
                                            <th className="p-2.5 w-24 text-center">
                                                {isDISC ? 'DISC' : 'Kunci'}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-slate-700">
                                        {parsedQuestions.map((q, idx) => {
                                            const correctOpt = q.options.find((o) => o.score_weight > 0)
                                            return (
                                                <tr key={idx} className="hover:bg-slate-50/80">
                                                    <td className="p-2.5 text-center font-bold text-slate-400">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="p-2.5">
                                                        <p className="line-clamp-1 font-medium"></p>
                                                        <span className="text-[10px] text-slae-400">
                                                            {q.options.length} opsi pilihan
                                                        </span>
                                                    </td>
                                                    <td className="p-2.5 text-center">
                                                        {isDISC ?  (
                                                            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[10px] border border-purple-200">
                                                                4 Profil    
                                                            </span>
                                                        ) : (
                                                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                                                                {correctOpt ? `Opsi ${correctOpt.option_label}` : '-'}
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Pesan Error */}
                    {errorMsg && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}
                </div>

                <DialogFooter className="gap-2 sm:gap-0 mt-2">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setOpen(false)}
                        className="text-slate-500 rounded-xl"
                    >
                        Batal
                    </Button>
                    <Button
                    type="button"
                    disabled={parsedQuestions.length === 0 || loading}
                    onClick={handleSaveBulk}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl px-5 text-sm shadow-md shadow-emerald-600/20 flex items-center gap-2"
                    >
                        {
                            loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Menyimpan Soal...</span>
                                </>
                            ) : (
                                <span>Simpan {parsedQuestions.length} Soal ke Modul</span>
                            )
                        }
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}