'use client'
import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
    Users,
    UserPlus,
    Search,
    Copy,
    Check,
    Clock,
    CheckCircle2,
    AlertTriangle,
    ExternalLink,
    Mail,
    Briefcase,
    Phone,
    Layers,
    Trash2,
    Download,
    MessageCircle,
    Sparkles,
    Info,
} from 'lucide-react'
import {
    AllPositionPresets,
    getPresetForPosition,
} from '@/lib/spk-helper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { ModalPsychogram } from '@/components/admin/modal-psychogram'
import { ModalImportCandidates } from '@/components/admin/modal-import-candidates'
import { ModalReviewAnswers } from '@/components/admin/modal-review-answers'

interface CandidateSession {
    id: string
    status: 'invited' | 'in_progress' | 'completed' | 'expired'
    total_score: number | null
    tab_switch_count: number
    result_summary?: {
        type?: string
        dominant_trait?: string
    }
    started_at?: string
    submitted_at?: string
    expires_at?: string
    test_packages?: {
        id: string
        title: string
        category: string
    }
}

interface CandidateItem {
    id: string
    full_name: string
    email: string
    phone_number: string | null
    target_position: string
    access_token: string
    created_at: string
    candidate_sessions?: CandidateSession[]
}

interface PackageItem {
    id: string
    title: string
    category: string
    duration_minutes: number
    question_count: number
}

export default function CandidateManagementPage() {
    const [candidates, setCandidates] = useState<CandidateItem[]>([])
    const [packages, setPackages] = useState<PackageItem[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')

    //state modal tambah kandidat
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [copiedToken, setCopiedToken] = useState<string | null>(null)
    const [newlyCreatedLink, setNewlyCreatedLink] = useState<string | null>(null)

    // Master preset posisi dari SPK dan mode posisi custom
    const [allPositionPresets, setAllPositionPresets] = useState<AllPositionPresets | null>(null)
    const [isCustomPosition, setIsCustomPosition] = useState(false)
    const [customPositionName, setCustomPositionName] = useState('')

    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        phone_number: '',
        target_position: '',
        expiry_days: '3'
    })

    // Muat preset posisi SPK dari localStorage
    const loadPositionPresets = () => {
        try {
            const saved = localStorage.getItem('spk_position_presets')
            if (saved) {
                const parsed = JSON.parse(saved)
                setAllPositionPresets(parsed)
            }
        } catch (e) {
            console.error('Gagal memuat preset posisi SPK:', e)
        }
    }

    // Muat data kandidat (Api)
    const fetchCandidates = async () => {
        try {
            const res = await fetch('/api/candidates')
            const json = await res.json()
            if (json.success && json.data) {
                setCandidates(json.data)
            }
        } catch (err) {
            console.error('Gagal memuat kandidat:', err)
        } finally {
            setLoading(false)
        }
    }

    // hapus kandidat
    const handleDeleteCandidate = async (candidateId: string, candidateName: string) => {
        if (!confirm(`Apakah Anda yakin ingin menghapus kandidat "${candidateName}" beserta seluruh hasil ujiannya?`)) {
            return
        }

        try {
            const res = await fetch(`/api/candidates/${candidateId}`, {
                method: 'DELETE',
            })
            const result = await res.json()

            if (result.success) {
                fetchCandidates()
            } else {
                alert(result.error || 'Gagal menghapus kandidat')
            }
        } catch (err) {
            console.error('Error deleting candidate:', err)
            alert('Terjadi kesalahan jaringan saat menghapus kandidat.')
        }
    }

    // ekspor csv
    const handleExportCSV = () => {
        if (filteredCandidates.length === 0) {
            alert('Tidak ada data pelamar untuk diekspor.')
            return
        }

        // Header kolom CSV
        const headers = [
            'No',
            'Nama Kandidat',
            'Email',
            'Nomor Telepon',
            'Posisi Dilamar',
            'Status Asesmen',
            'Hasil Tiap Modul Tes',
            'Tipe Karakter DISC',
            'Integritas (Anti-Cheat)',
            'Tanggal Registrasi'
        ]

        // format baris data
        const rows = filteredCandidates.map((cand, index) => {
            const sessions = cand.candidate_sessions || []
            const overallStatus = getCandidateOverallStatus(sessions)
            const totalSwitches = sessions.reduce((acc, s) => acc + (s.tab_switch_count || 0), 0)

            // Ringkasan nilai per modul
            const moduleScores = sessions.map((s) => {
                const title = s.test_packages?.title || 'Modul Tes'
                const score = s.status === 'completed'
                    ? (s.total_score !== null ? `${s.total_score}%` : 'Tuntas')
                    : 'Belum Selesai'
                return `${title}: ${score}`
            }).join(' | ')

            // Tipe Kepribadian DISC
            const discSession = sessions.find(
                (s) => s.test_packages?.category === 'Kepribadian' || s.result_summary?.type === 'disc'
            )
            const discType = discSession?.result_summary?.dominant_trait
                ? `Tipe ${discSession.result_summary.dominant_trait}`
                : '-'

            // Label Status
            let statusText = 'Diundang'
            if (overallStatus === 'completed') statusText = 'Selesai Semua Modul'
            else if (overallStatus === 'in_progress') statusText = 'Sedang Mengerjakan'

            const dateStr = new Date(cand.created_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            })

            return [
                index + 1,
                `"${cand.full_name.replace(/"/g, '""')}"`,
                `"${cand.email.replace(/"/g, '""')}"`,
                `"${(cand.phone_number || '-').replace(/"/g, '""')}"`,
                `"${cand.target_position.replace(/"/g, '""')}"`,
                `"${statusText}"`,
                `"${moduleScores.replace(/"/g, '""')}"`,
                `"${discType}"`,
                `"${totalSwitches === 0 ? 'Bersih (0x)' : `${totalSwitches}x Pindah Tab`}"`,
                `"${dateStr}"`
            ].join(',')
        })

        // Gabungkan dengan BOM UTF-8
        const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')

        const timestamp = new Date().toISOString().slice(0, 10)
        link.href = url
        link.setAttribute('download', `Rekap_Pelamar_Psikotes_${timestamp}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }

    // fungsi kirim undangan viw WA
    const handleSendWhatsApp = (cand: CandidateItem) => {
        if (!cand.phone_number) {
            alert('Kandidat ini belum memiliki nomor telepon/WhatsApp.')
            return
        }

        // normalisasi format nomor HP
        let cleanedPhone = cand.phone_number.replace(/[^0-9]/g, '')
        if (cleanedPhone.startsWith('0')) {
            cleanedPhone = '62' + cleanedPhone.slice(1)
        }

        const origin = typeof window !== 'undefined' ? window.location.origin : ''
        const examUrl = `${origin}/exam/${cand.access_token}`

        const firstSession = cand.candidate_sessions?.[0]
        const expiryText = firstSession?.expires_at
            ? new Date(firstSession.expires_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            }) + ' WIB' : '3 hari pesan ini diterima'
        const message = `Halo *${cand.full_name}*,
Selamat! Lamaran Anda untuk posisi *${cand.target_position}* di perusahaan kami telah memasuki tahap Asesmen Psikotes Online.
Silakan akses lembar ujian Anda melalui tautan resmi berikut:
👉 ${examUrl}
📌 *Petunjuk & Tata Tertib Ujian:*
1. Gunakan perangkat laptop/PC dengan koneksi internet yang stabil.
2. Dilarang berpindah tab/jendela selama ujian (sistem dilengkapi deteksi anti-cheat otomatis).
3. Kerjakan di ruangan yang tenang dan kondusif.

*Batas Pengerjaan:* Berlaku s/d ${expiryText}
Semoga berhasil dalam proses asesmen ini!
Salam hangat,
*Tim Rekrutmen & HR*`
        window.open(`https://wa.me/${cleanedPhone}?text=${encodeURIComponent(message)}`, '_blank')

    }
    // 2. Fungsi Kirim Undangan via Email
    const handleSendEmail = (cand: CandidateItem) => {
        const origin = typeof window !== 'undefined' ? window.location.origin : ''
        const examUrl = `${origin}/exam/${cand.access_token}`
        const subject = `[Undangan Asesmen Psikotes Online] - ${cand.target_position} - ${cand.full_name}`
        const body = `Yth. ${cand.full_name},
Terima kasih atas ketertarikan Anda melamar untuk posisi ${cand.target_position} di perusahaan kami.
Kami mengundang Anda untuk mengikuti tahapan Asesmen Psikotes Online melalui tautan resmi khusus Anda di bawah ini:
${examUrl}
Petunjuk Pengerjaan:
1. Pastikan Anda menggunakan perangkat laptop/komputer dengan browser versi terbaru.
2. Selama ujian berlangsung, mohon tidak berpindah tab atau meminimalkan jendela karena aktivitas tersebut tercatat otomatis oleh sistem integritas kami.
3. Seluruh jawaban Anda tersimpan secara otomatis (auto-save).
Apabila Anda mengalami kendala teknis saat mengakses tautan ujian, silakan membalas email ini.
Semoga sukses dalam proses asesmen.
Hormat kami,
Tim Rekrutmen & HR`
        window.location.href = `mailto:${cand.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    }

    useEffect(() => {
        let isActive = true

        const loadInitialData = async () => {
            try {
                const [candidatesResponse, packagesResponse] = await Promise.all([
                    fetch('/api/candidates'),
                    fetch('/api/packages'),
                ])
                const [candidatesJson, packagesJson] = await Promise.all([
                    candidatesResponse.json(),
                    packagesResponse.json(),
                ])

                if (!isActive) return
                if (candidatesJson.success && candidatesJson.data) {
                    setCandidates(candidatesJson.data)
                }
                if (packagesJson.success && packagesJson.data) {
                    setPackages(packagesJson.data)
                }
            } catch (err) {
                console.error('Gagal memuat data kandidat dan paket tes:', err)
            } finally {
                if (isActive) setLoading(false)
            }
        }

        void loadInitialData()
        return () => {
            isActive = false
        }
    }, [])

    // Tangani pendaftaran kandidat baru
    const handleRegisterCandidate = async (e: React.FormEvent) => {
        e.preventDefault()

        const finalPosition = isCustomPosition
            ? customPositionName.trim()
            : formData.target_position.trim()

        if (!finalPosition) {
            alert('Silakan pilih atau masukkan posisi pekerjaan untuk kandidat.')
            return
        }

        setSubmitting(true)

        try {
            const expiryDate = new Date()
            expiryDate.setDate(expiryDate.getDate() + parseInt(formData.expiry_days || '3'))

            const payload = {
                full_name: formData.full_name,
                email: formData.email,
                phone_number: formData.phone_number,
                target_position: finalPosition,
                expires_at: expiryDate.toISOString(),
            }

            const res = await fetch('/api/candidates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })

            const result = await res.json()

            if (result.success) {
                setNewlyCreatedLink(result.data?.exam_link || `/exam/${result.data?.candidate?.access_token}`)
                fetchCandidates()
                setFormData({
                    full_name: '',
                    email: '',
                    phone_number: '',
                    target_position: '',
                    expiry_days: '3'
                })
                setIsCustomPosition(false)
                setCustomPositionName('')
            } else {
                alert(result.error || 'Gagal mendaftarkan kandidat')
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Kesalahan tidak diketahui'
            alert('Terjadi kesalahan: ' + message)
        } finally {
            setSubmitting(false)
        }
    }

    // Salin link ujian
    const handleCopyLink = (token: string) => {
        const origin = typeof window !== 'undefined' ? window.location.origin : ''
        const url = `${origin}/exam/${token}`
        navigator.clipboard.writeText(url)
        setCopiedToken(token)
        setTimeout(() => setCopiedToken(null), 2500)
    }

    // Helper menghitung status keseluruhan kandidat
    const getCandidateOverallStatus = (sessions?: CandidateSession[]) => {
        if (!sessions || sessions.length === 0) return 'invited'
        const total = sessions.length
        const completed = sessions.filter((s) => s.status === 'completed').length
        const inProgress = sessions.filter((s) => s.status === 'in_progress').length

        if (completed === total) return 'completed'
        if (inProgress > 0 || completed > 0) return 'in_progress'
        return 'invited'
    }

    // filter pencarian
    const filteredCandidates = candidates.filter((cand) => {
        const matchesSearch =
            cand.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            cand.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            cand.target_position.toLowerCase().includes(searchQuery.toLowerCase())

        const overallStatus = getCandidateOverallStatus(cand.candidate_sessions)

        if (statusFilter === 'all') return matchesSearch
        return matchesSearch && overallStatus === statusFilter
    })

    // Perhitungan ringkasan metrik
    const totalCandidates = candidates.length
    const completedCount = candidates.filter(
        (c) => getCandidateOverallStatus(c.candidate_sessions) === 'completed'
    ).length
    const inProgressCount = candidates.filter(
        (c) => getCandidateOverallStatus(c.candidate_sessions) === 'in_progress'
    ).length

    // total durasi semua paket tes
    const totalDuration = packages.reduce((acc, p) => acc + (p.duration_minutes || 0), 0)

    // 1. Daftar posisi yang memiliki standar SPK khusus dari Kriteria & Bobot SPK
    const spkCustomPositions = allPositionPresets?.positions
        ? Object.keys(allPositionPresets.positions)
        : []

    // 2. Daftar posisi yang sudah ada dari database pelamar
    const existingCandidatePositions = Array.from(
        new Set(candidates.map((c) => c.target_position).filter(Boolean))
    ) as string[]

    // 3. Posisi pelamar yang belum memiliki konfigurasi standar SPK khusus
    const otherPositions = existingCandidatePositions.filter(
        (pos) => !spkCustomPositions.some((p) => p.trim().toLowerCase() === pos.trim().toLowerCase())
    )

    // 4. Posisi saran jika sistem belum memiliki data
    const defaultPositionSuggestions = ['Frontend Developer', 'Backend Developer', 'UI/UX Designer', 'Data Analyst', 'HR Specialist']
    const suggestionPositions = (spkCustomPositions.length === 0 && otherPositions.length === 0)
        ? defaultPositionSuggestions
        : []

    // 5. Cek status preset posisi yang sedang dipilih saat ini di form
    const currentSelectedPos = isCustomPosition ? customPositionName : formData.target_position
    const activePositionPreset = currentSelectedPos
        ? getPresetForPosition(currentSelectedPos, allPositionPresets || undefined)
        : null

    return (
        <div className="space-y-8">
            {/* Header Halaman */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2x1 font-bold text-slate-900 tracking-tight">
                        Manajemen Kandidat
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Kelola pelamar, buat token link ujian, dan pantau hasil asesmen secara real-time
                    </p>
                </div>

                {/* Tombol Aksi Header: Export dan Undang */}
                <div className="flex items-center gap-2.5 flex-wrap">
                    {/* Tombol Export */}
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleExportCSV}
                        className="rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border-slate-200 flex items-center gap-1.5 shadow-xs h-10 px-3.5"
                    >
                        <Download className="w-4 h-4 text-emerald-600" />
                        <span>Export Excel</span>
                    </Button>


                    {/* Tombol Import CSV/Excel Massal */}
                    <ModalImportCandidates onSuccess={fetchCandidates} />

                    {/* Modal dialog undang kandidat */}
                    <Dialog
                        open={isModalOpen}
                        onOpenChange={(open) => {
                            setIsModalOpen(open)
                            if (open) {
                                loadPositionPresets()
                            } else {
                                setNewlyCreatedLink(null)
                                setIsCustomPosition(false)
                                setCustomPositionName('')
                            }
                        }}>
                        <DialogTrigger asChild>
                            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-x1 px-4 py-2.5 flex items-center gap-2 shadow-sm shadow-indigo-600/20">
                                <UserPlus className="w-4 h-4" />
                                <span>Undang Kandidat</span>
                            </Button>
                        </DialogTrigger>

                        <DialogContent className="sm:max-w-md bg-white rounded-2xl">
                            <DialogHeader>
                                <DialogTitle className="text-lg font-bold text-slate-900">
                                    Undang Kandidat Ujian
                                </DialogTitle>
                                <DialogDescription className="text-xs text-slate-500">
                                    Sistem akan membuat token dan link ujian unik khusus untuk kandidat ini.
                                </DialogDescription>
                            </DialogHeader>

                            {newlyCreatedLink ? (
                                <div className="py-4 space-y-4">
                                    <div className="p-4 rounded-x1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 ">
                                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                                        <span>Kandidat berhasil didaftarkan! Tautan ujian siap dikirimkan.</span>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label className="text-xs font-semibold text-slate-700">
                                            Tautan Ujian Kandidat:
                                        </Label>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                readOnly
                                                value={
                                                    typeof window !== 'undefined'
                                                        ? `${window.location.origin}${newlyCreatedLink}`
                                                        : newlyCreatedLink
                                                }
                                                className="bg-slate-50 text-xs font-mono rounded-x1 h-10 select-all"
                                            />
                                            <Button
                                                type="button"
                                                onClick={() => {
                                                    const origin = typeof window !== 'undefined' ? window.location.origin : ''
                                                    navigator.clipboard.writeText(`${origin}${newlyCreatedLink}`)
                                                    alert('Tautan berhasil disalin!')
                                                }}
                                                className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl h-10 px-3 shrink-0"
                                            >
                                                <Copy className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={() => {
                                            setNewlyCreatedLink(null)
                                            setIsModalOpen(false)
                                        }}
                                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-x1 text-sm"
                                    >
                                        Selesai
                                    </Button>
                                </div>
                            ) : (
                                <form onSubmit={handleRegisterCandidate} className="space-y-4 py-2">
                                    {/* Nama Lengkap */}
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cand_name" className="text-xs font-semibold text-slate-700">
                                            Nama Lengkap
                                        </Label>
                                        <Input
                                            id="cand_name"
                                            required
                                            placeholder="Contoh: Dimas Pratama"
                                            value={formData.full_name}
                                            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                            className="rounded-xl text-sm"
                                        />
                                    </div>
                                    {/* Email */}
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cand_email" className="text-xs font-semibold text-slate-700">
                                            Email Kandidat
                                        </Label>
                                        <Input
                                            id="cand_email"
                                            type="email"
                                            required
                                            placeholder="dimas@example.com"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="rounded-xl text-sm"
                                        />
                                    </div>
                                    {/* Nomor WhatsApp */}
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cand_phone" className="text-xs font-semibold text-slate-700">
                                            Nomor WhatsApp / HP (Opsional)
                                        </Label>
                                        <Input
                                            id="cand_phone"
                                            placeholder="08123456789"
                                            value={formData.phone_number}
                                            onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                                            className="rounded-xl text-sm"
                                        />
                                    </div>
                                    {/* Posisi Pekerjaan (Terintegrasi Standar SPK) */}
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="cand_pos_select" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                                                <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                                                Posisi Pekerjaan
                                            </Label>
                                            <Link
                                                href="/kriteria"
                                                target="_blank"
                                                className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold hover:underline flex items-center gap-1"
                                                title="Buka menu Kriteria & Bobot SPK di tab baru"
                                            >
                                                <span>Standar SPK</span>
                                                <ExternalLink className="w-3 h-3" />
                                            </Link>
                                        </div>

                                        <select
                                            id="cand_pos_select"
                                            value={isCustomPosition ? '__custom__' : formData.target_position}
                                            onChange={(e) => {
                                                const val = e.target.value
                                                if (val === '__custom__') {
                                                    setIsCustomPosition(true)
                                                    setFormData({ ...formData, target_position: customPositionName })
                                                } else {
                                                    setIsCustomPosition(false)
                                                    setFormData({ ...formData, target_position: val })
                                                }
                                            }}
                                            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
                                        >
                                            <option value="" disabled>-- Pilih Posisi Pekerjaan --</option>

                                            {/* Grup: Posisi dengan Standar SPK Khusus */}
                                            {spkCustomPositions.length > 0 && (
                                                <optgroup label="✨ Standar SPK Khusus (Terkonfigurasi)">
                                                    {spkCustomPositions.map((pos) => (
                                                        <option key={`spk-${pos}`} value={pos}>
                                                            {pos} (Standar Khusus)
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            )}

                                            {/* Grup: Posisi dari Data Pelamar Lainnya */}
                                            {otherPositions.length > 0 && (
                                                <optgroup label="📋 Posisi Terdaftar Lainnya (Standar Global)">
                                                    {otherPositions.map((pos) => (
                                                        <option key={`cand-${pos}`} value={pos}>
                                                            {pos}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            )}

                                            {/* Saran Posisi Awal */}
                                            {suggestionPositions.length > 0 && (
                                                <optgroup label="💡 Saran Posisi">
                                                    {suggestionPositions.map((pos) => (
                                                        <option key={`sug-${pos}`} value={pos}>
                                                            {pos}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            )}

                                            {/* Pilihan Menambah Posisi Baru */}
                                            <optgroup label="➕ Opsi Baru">
                                                <option value="__custom__">+ Tambah Posisi Baru / Ketik Manual...</option>
                                            </optgroup>
                                        </select>

                                        {/* Input jika admin memilih Ketik Manual / Tambah Posisi Baru */}
                                        {isCustomPosition && (
                                            <div className="mt-2 space-y-1.5 p-2.5 bg-indigo-50/60 border border-indigo-100 rounded-xl">
                                                <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-900">
                                                    <span>Nama Posisi Jabatan Baru:</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setIsCustomPosition(false)
                                                            setCustomPositionName('')
                                                            setFormData({ ...formData, target_position: '' })
                                                        }}
                                                        className="text-slate-400 hover:text-slate-600 text-[10px]"
                                                    >
                                                        Batal
                                                    </button>
                                                </div>
                                                <Input
                                                    id="cand_pos_custom"
                                                    required={isCustomPosition}
                                                    placeholder="Contoh: Mobile Flutter Developer"
                                                    value={customPositionName}
                                                    onChange={(e) => {
                                                        setCustomPositionName(e.target.value)
                                                        setFormData({ ...formData, target_position: e.target.value })
                                                    }}
                                                    className="rounded-lg text-xs h-9 bg-white border-indigo-200 focus:ring-indigo-500"
                                                    autoFocus
                                                />
                                                <p className="text-[10px] text-slate-500 flex items-center gap-1">
                                                    <Info className="w-3 h-3 text-amber-500 shrink-0" />
                                                    Posisi ini akan dievaluasi dengan <strong>Standar Global</strong> hingga Anda mengatur bobotnya di Kriteria SPK.
                                                </p>
                                            </div>
                                        )}

                                        {/* Indikator Status SPK untuk Posisi yang Dipilih */}
                                        {!isCustomPosition && formData.target_position && (
                                            <div className="pt-0.5">
                                                {activePositionPreset?.isCustom ? (
                                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                                                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                        <span>Tersinkronisasi ke <strong>Standar SPK: {activePositionPreset.presetName}</strong></span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                                                        <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                                        <span>Menggunakan <strong>Standar Penilaian Global (Default)</strong></span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/*Masa Berlaku Tautan Ujian */}
                                    <div className="space-y-1.5">
                                        <Label htmlFor="expiry" className="text-xs font-semibold text-slate-700">
                                            Masa berlaku tautan ujian
                                        </Label>
                                        <select id="expiry"
                                            value={formData.expiry_days}
                                            onChange={(e) => setFormData({ ...formData, expiry_days: e.target.value})}
                                            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus: outline-none focus: ring-2 focus:ring-indigo-500"
                                        >
                                                <option value="1">1 Hari</option>
                                                <option value="3">3 Hari</option>
                                                <option value="5">5 Hari</option>
                                                <option value="7">7 Hari</option>
                                        </select>
                                    </div>

                                    {/* Info Cakupan Seluruh Paket Tes */}
                                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-x1 space-y-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-bold text-slate-800 flex items-center gap-1.5">
                                                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                                                Cakupan Rangkaian Tes:
                                            </span>
                                            <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                                                Total: {totalDuration} Menit
                                            </span>
                                        </div>
                                        <ul className="text-xs text-slate-600 space-y-1 pl-1">
                                            {packages.map((pkg) => (
                                                <li key={pkg.id} className="flex items-center gap-2">
                                                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                    <span className="text-[10px] text-slate-500">{pkg.title}</span>
                                                    <span className="text-[10px] text-slate-400">({pkg.duration_minutes} Menit)</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <DialogFooter className="pt-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setIsModalOpen(false)}
                                            className="rounded-xl text-sm"
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={submitting}
                                            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm"
                                        >
                                            {submitting ? 'Menyimpan...' : 'Generate Tautan Ujian'}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            )}
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Grid Statistik Ringkas */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-x1 bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Users className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Total Kandidat
                        </p>
                        <p className="text-2x1 font-bold text-slate-900">{totalCandidates}</p>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-x1 bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <Clock className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Sedang Mengerjakan
                        </p>
                        <p className="text-2x1 font-bold text-slate-900">{inProgressCount}</p>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Selesai Semua Modul
                        </p>
                        <p className="text-2xl font-bold text-slate-900">{completedCount}</p>
                    </div>
                </div>
            </div>

            {/* Filter Search Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Input Search */}
                <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <Input
                        placeholder="Cari nama, email, atau posisi..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 h-10 rounded-xl text-xs bg-slate-50/50 border-slate-200 focus:bg-white"
                    />
                </div>

                {/* Filter status */}
                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                    {[
                        { label: 'Semua', value: 'all' },
                        { label: 'Diundang', value: 'invited' },
                        { label: 'Sedang Mengerjakan', value: 'in_progress' },
                        { label: 'Selesai', value: 'completed' },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => setStatusFilter(tab.value)}
                            className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${statusFilter === tab.value
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:bg-slate-100'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tabel data kandidat */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                        Memuat data kandidat...
                    </div>
                ) : filteredCandidates.length === 0 ? (
                    <div className="p-12 text-center">
                        <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                        <h3 className="font-bold text-slate-800 text-sm">Belum ada kandidat</h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                            {searchQuery
                                ? 'Tidak ada kandidat yang cocok dengan pencarian Anda.'
                                : 'Mulai dengan mengundang kandidat pertama Anda untuk mengikuti asesmen.'}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                    <th className="py-3.5 px-6">Kandidat</th>
                                    <th className="py-3.5 px-6">Posisi</th>
                                    <th className="py-3.5 px-6">Progress Modul</th>
                                    <th className="py-3.5 px-6">Hasil per Modul</th>
                                    <th className="py-3.5 px-6">Integritas (Anti-Cheat)</th>
                                    <th className="py-3.5 px-6 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                                {filteredCandidates.map((cand) => {
                                    const sessions = cand.candidate_sessions || []
                                    const total = sessions.length
                                    const completed = sessions.filter((s) => s.status === 'completed').length
                                    const overallStatus = getCandidateOverallStatus(sessions)
                                    const totalSwitches = sessions.reduce((acc, s) => acc + (s.tab_switch_count || 0), 0)

                                    return (
                                        <tr key={cand.id} className="hover:bg-slate-50/70 transition-colors">
                                            {/* Info Kandidat */}
                                            <td className="py-4 px-6">
                                                <div className="font-bold text-slate-900 text-sm">
                                                    {cand.full_name}
                                                </div>
                                                <div className="text-slate-400 text-[11px] flex items-center gap-2 mt-0.5">
                                                    <span className="flex items-center gap-1">
                                                        <Mail className="w-3 h-3" />
                                                        {cand.email}
                                                    </span>
                                                    {cand.phone_number && (
                                                        <span className="flex items-center gap-1">
                                                            • <Phone className="w-3 h-3" />
                                                            {cand.phone_number}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Posisi */}
                                            <td className="py-4 px-6 font-medium text-slate-800">
                                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px]">
                                                    <Briefcase className="w-3 h-3 text-slate-500" />
                                                    {cand.target_position}
                                                </div>
                                            </td>

                                            {/* Progress ujian */}
                                            <td className="py-4 px-6">
                                                {overallStatus === 'completed' && (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                                        Selesai Semua ({completed}/{total})
                                                    </span>
                                                )}
                                                {overallStatus === 'in_progress' && (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px] border border-amber-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                                                        Progres ({completed}/{total} Modul)
                                                    </span>
                                                )}
                                                {overallStatus === 'invited' && (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px] border border-blue-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                                                        Diundang (/{total})
                                                    </span>
                                                )}
                                            </td>

                                            {/* Skor/Nilai per Modul */}
                                            <td className="py-4 px-6">
                                                <div className="flex flex-col gap-1">
                                                    {sessions.map((sess) => (
                                                        <div key={sess.id} className="text-[11px] flex items-center justify-between gap-3">
                                                            <span className="text-slate-500 truncate max-w-[140px]">
                                                                {sess.test_packages?.title || 'Modul Tes'}:
                                                            </span>
                                                            <span className="font-bold text-slate-800">
                                                                {sess.status === 'completed' ? (
                                                                    sess.total_score !== null ? (
                                                                        <span className="text-indigo-600 font-extrabold">{sess.total_score}</span>
                                                                    ) : (
                                                                        <span className="text-emerald-600 font-semibold">Tuntas</span>
                                                                    )
                                                                ) : (
                                                                    <span className="text-slate-300 font-normal">-</span>
                                                                )}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>

                                            {/* Peringatan pindah tab */}
                                            <td className="py-4 px-6">
                                                {totalSwitches > 0 ? (
                                                    <span className="inline-flex items-center gap-1 text-rose-600 font-semibold text-[11px]">
                                                        <AlertTriangle className="w-3.5 h-3.5" />
                                                        {totalSwitches}x Pindah Tab
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400 text-[11px]">Bersih (0x)</span>
                                                )}
                                            </td>

                                            {/* Tombol Aksi */}
                                            <td className="py-4 px-6 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {/* Tombol Rapor Psikogram */}
                                                    <ModalPsychogram candidate={cand} />

                                                    {/* Tombol Review Lembar Jawaban */}
                                                    <ModalReviewAnswers candidate={cand} />

                                                    {/* Tombol kirim WA */}
                                                    <button
                                                        onClick={() => handleSendWhatsApp(cand)}
                                                        title="Kirim Undangan via WhatsApp"
                                                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200 transition-colors">
                                                            <MessageCircle className="w-4 h-4 text-emerald-600" />
                                                    </button>

                                                    {/* Tombol Kirim Email */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSendEmail(cand)}
                                                        title="Kirim Undangan via Email"
                                                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                                                    >
                                                        <Mail className="h-4 w-4 text-blue-600" />
                                                    </button>

                                                    {/* Salin Tautan Ujian */}
                                                    <button
                                                        onClick={() => handleCopyLink(cand.access_token)}
                                                        title="Salin Tautan Ujian"
                                                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                                                    >
                                                        {copiedToken === cand.access_token ? (
                                                            <Check className="w-4 h-4 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="w-4 h-4" />
                                                        )}
                                                    </button>

                                                    {/* Buka Layar Ujian */}
                                                    {/* <a
                                                        href={`/exam/${cand.access_token}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title="Buka Layar Ujian"
                                                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                                                    >
                                                        <ExternalLink className="w-4 h-4" />
                                                    </a> */}

                                                    {/* Tombol Hapus Kandidat */}
                                                    <button onClick={
                                                        () => handleDeleteCandidate(cand.id, cand.full_name)
                                                    } title="Hapus Kandidat"
                                                        className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}