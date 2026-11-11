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
  Users,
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
import { Label } from '@/components/ui/label'

interface ParsedCandidate {
  full_name: string
  email: string
  phone_number: string
  target_position: string
}

interface ModalImportCandidatesProps {
  onSuccess: () => void
}

export function ModalImportCandidates({ onSuccess }: ModalImportCandidatesProps) {
  const [open, setOpen] = useState(false)
  const [parsedCandidates, setParsedCandidates] = useState<ParsedCandidate[]>([])
  const [fileName, setFileName] = useState<string | null>(null)
  const [expiryDays, setExpiryDays] = useState('3')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 1. Download Template CSV
  const handleDownloadTemplate = () => {
    const csvContent =
      'Nama Lengkap,Email,Nomor Telepon,Posisi Dilamar\n' +
      '"Dimas Pratama","dimas.pratama@gmail.com","081234567890","Frontend Developer"\n' +
      '"Siti Rahma","siti.rahma@yahoo.com","085712345678","HR Specialist"\n' +
      '"Budi Santoso","budi.santoso@gmail.com","082198765432","Data Analyst"'

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'template_import_kandidat.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // 2. Parser CSV yang mendukung delimiter koma (,) dan titik koma (;)
  const parseCSVLine = (line: string, delimiter: string): string[] => {
    const result: string[] = []
    let cur = ''
    let inQuotes = false

    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes
      } else if (char === delimiter && !inQuotes) {
        result.push(cur.trim())
        cur = ''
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
          setErrorMsg('File kosong atau tidak dapat dibaca.')
          return
        }

        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length > 0)

        if (lines.length < 2) {
          setErrorMsg('File minimal harus berisi baris header dan minimal 1 data kandidat.')
          return
        }

        // Deteksi pemisah koma atau titik koma
        const header = lines[0]
        const delimiter = header.includes(';') ? ';' : ','

        const parsed: ParsedCandidate[] = []

        for (let i = 1; i < lines.length; i++) {
          const cols = parseCSVLine(lines[i], delimiter)
          if (cols.length < 2) continue

          const fullName = cols[0] || ''
          const email = cols[1] || ''
          const phone = cols[2] || ''
          const position = cols[3] || 'Pelamar Umum'

          if (!fullName || !email) continue

          parsed.push({
            full_name: fullName,
            email,
            phone_number: phone,
            target_position: position,
          })
        }

        if (parsed.length === 0) {
          setErrorMsg('Tidak ditemukan format baris kandidat yang valid (Nama dan Email wajib diisi).')
          return
        }

        setParsedCandidates(parsed)
      } catch (err: any) {
        setErrorMsg('Gagal membaca file CSV: ' + err.message)
      }
    }

    reader.readAsText(file)
  }

  // 3. Simpan dan Daftarkan Kandidat Massal
  const handleSaveBulk = async () => {
    if (parsedCandidates.length === 0) return
    setLoading(true)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/candidates/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidates: parsedCandidates,
          expiry_days: expiryDays,
        }),
      })

      const json = await res.json()

      if (!json.success) {
        throw new Error(json.error || 'Gagal mengimpor data kandidat.')
      }

      onSuccess()
      setOpen(false)
      setParsedCandidates([])
      setFileName(null)
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setParsedCandidates([])
    setFileName(null)
    setErrorMsg(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="border-slate-200 text-slate-700 bg-white hover:bg-slate-50 font-semibold text-xs rounded-xl h-10 px-3.5 flex items-center gap-1.5 shadow-xs shrink-0"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Import CSV/Excel</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl bg-white rounded-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-slate-900">
                Import Kandidat Massal
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Unggah daftar puluhan pelamar sekaligus dan buatkan token ujian secara instan.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 my-3">
          {/* Step 1: Download Template */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                Format Kolom Spreadsheet
              </p>
              <p className="text-[11px] text-slate-500">
                Pastikan file memiliki kolom: <strong>Nama Lengkap, Email, Nomor Telepon, Posisi Dilamar</strong>.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              className="bg-white hover:bg-slate-50 border-slate-200 text-indigo-600 font-semibold text-xs rounded-xl flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Template</span>
            </Button>
          </div>

          {/* Pengaturan Batas Waktu Link */}
          <div className="space-y-1.5">
            <Label htmlFor="bulk-expiry" className="text-xs font-semibold text-slate-700">
              Masa Berlaku Tautan Ujian untuk Batch Ini
            </Label>
            <select
              id="bulk-expiry"
              value={expiryDays}
              onChange={(e) => setExpiryDays(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="1">1 Hari (24 Jam)</option>
              <option value="3">3 Hari (Rekomendasi Standar HR)</option>
              <option value="5">5 Hari</option>
              <option value="7">7 Hari (1 Minggu)</option>
            </select>
          </div>

          {/* Step 2: Upload Area */}
          {parsedCandidates.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/30 transition-all rounded-2xl p-8 text-center cursor-pointer flex flex-col items-center justify-center gap-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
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
                  Mendukung file .csv (Pemisah koma atau titik koma dari Excel)
                </p>
              </div>
            </div>
          ) : (
            /* Step 3: Preview Data */
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-semibold text-emerald-900">
                    {fileName} ({parsedCandidates.length} kandidat siap didaftarkan)
                  </span>
                </div>
                <button
                  type="button"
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
                      <th className="p-2.5 w-10 text-center">No</th>
                      <th className="p-2.5">Nama Kandidat</th>
                      <th className="p-2.5">Email</th>
                      <th className="p-2.5">Posisi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {parsedCandidates.map((c, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80">
                        <td className="p-2.5 text-center font-bold text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="p-2.5 font-semibold text-slate-800">
                          {c.full_name}
                        </td>
                        <td className="p-2.5 text-slate-500">{c.email}</td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium text-[10px]">
                            {c.target_position}
                          </span>
                        </td>
                      </tr>
                    ))}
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
            className="text-slate-500 rounded-xl text-xs"
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={parsedCandidates.length === 0 || loading}
            onClick={handleSaveBulk}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl px-5 text-sm shadow-md shadow-emerald-600/20 flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mendaftarkan {parsedCandidates.length} Pelamar...</span>
              </>
            ) : (
              <span>Daftarkan {parsedCandidates.length} Kandidat</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
