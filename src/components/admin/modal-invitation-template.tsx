'use client'
import React, { useState, useEffect } from 'react'
import {
    Settings,
    MessageSquare,
    Mail,
    RotateCcw,
    Check,
    Save,
    Sparkles,
    Info
} from 'lucide-react'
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
    DialogTrigger
} from '@/components/ui/dialog'
import { useSiteDialog } from '@/components/providers/site-dialog-provider'

export interface InvitationTemplates {
    companyName: string
    waTemplate: string
    emailSubject: string
    emailBody: string
}

export const DEFAULT_TEMPLATES: InvitationTemplates = {
    companyName: 'PT. GREEN ENERGI UTAMA',
    waTemplate: `Halo *{nama}*,
Selamat! Lamaran Anda untuk posisi *{posisi}* di {perusahaan} telah memasuki tahap Asesmen Psikotes Online.
Silakan akses lembar ujian Anda melalui tautan resmi berikut:
👉 {link_ujian}
📌 *Petunjuk & Tata Tertib Ujian:*
1. Gunakan perangkat laptop/PC dengan koneksi internet yang stabil.
2. Dilarang berpindah tab/jendela selama ujian (sistem dilengkapi deteksi anti-cheat otomatis).
3. Kerjakan di ruangan yang tenang dan kondusif.
*Batas Pengerjaan:* Berlaku s/d {batas_waktu}
Semoga berhasil dalam proses asesmen ini!
Salam hangat,
*Tim Rekrutmen & HR {perusahaan}*`,
    emailSubject: `[Undangan Asesmen Psikotes Online] - {posisi} - {nama}`,
    emailBody: `Yth. {nama},
Terima kasih atas ketertarikan Anda melamar untuk posisi {posisi} di {perusahaan}.
Kami mengundang Anda untuk mengikuti tahapan Asesmen Psikotes Online melalui tautan resmi khusus Anda di bawah ini:
{link_ujian}
Petunjuk Pengerjaan:
1. Pastikan Anda menggunakan perangkat laptop/komputer dengan browser versi terbaru (disarankan Google Chrome).
2. Selama ujian berlangsung, mohon tidak berpindah tab atau meminimalkan jendela karena aktivitas tersebut tercatat otomatis oleh sistem integritas kami.
3. Seluruh jawaban Anda tersimpan secara otomatis (auto-save).
Batas Pengerjaan: Berlaku s/d {batas_waktu}
Apabila Anda mengalami kendala teknis saat mengakses tautan ujian, silakan membalas email ini.
Semoga sukses dalam proses asesmen.
Hormat kami,
Tim Rekrutmen & HR {perusahaan}`,
}

const STORAGE_KEY = 'hr_invitation_templates'

export function getInvitationTemplates(): InvitationTemplates {
    if (typeof window === 'undefined') return DEFAULT_TEMPLATES
    try {
        const stored = localStorage.getItem(STORAGE_KEY)
        if (stored) {
            return { ...DEFAULT_TEMPLATES, ...JSON.parse(stored) }
        }
    } catch (e) {
        console.error(e)
    }
    return DEFAULT_TEMPLATES
}

export function formatWhatsAppInvitation(
    candidate: { full_name: string; target_position: string; access_token: string },
    origin: string,
    expiryText: string
): string {
    const tpl = getInvitationTemplates()
    const url = `${origin}/exam/${candidate.access_token}`

    return tpl.waTemplate
        .replace(/{nama}/g, candidate.full_name)
        .replace(/{posisi}/g, candidate.target_position)
        .replace(/{link_ujian}/g, url)
        .replace(/{batas_waktu}/g, expiryText)
        .replace(/{perusahaan}/g, tpl.companyName || 'PT. GREEN ENERGI UTAMA')
}

export function formatEmailInvitation(
    candidate: { full_name: string; target_position: string; access_token: string },
    origin: string,
    expiryText: string
): { subject: string; body: string } {
    const tpl = getInvitationTemplates()
    const url = `${origin}/exam/${candidate.access_token}`

    const subject = tpl.emailSubject
        .replace(/{nama}/g, candidate.full_name)
        .replace(/{posisi}/g, candidate.target_position)
        .replace(/{link_ujian}/g, url)
        .replace(/{batas_waktu}/g, expiryText)
        .replace(/{perusahaan}/g, tpl.companyName || 'PT. GREEN ENERGI UTAMA')

    const body = tpl.emailBody
        .replace(/{nama}/g, candidate.full_name)
        .replace(/{posisi}/g, candidate.target_position)
        .replace(/{link_ujian}/g, url)
        .replace(/{batas_waktu}/g, expiryText)
        .replace(/{perusahaan}/g, tpl.companyName || 'PT. GREEN ENERGI UTAMA')

    return { subject, body }
}

export function ModalInvitationTemplate() {
    const { showConfirm } = useSiteDialog()
    const [open, setOpen] = useState(false)
    const [activeTab, setActiveTab] = useState<'wa' | 'email'>('wa')
    const [templates, setTemplates] = useState<InvitationTemplates>(DEFAULT_TEMPLATES)
    const [savedSuccess, setSavedSuccess] = useState(false)

    useEffect(() => {
        if (open) {
            setTemplates(getInvitationTemplates())
            setSavedSuccess(false)
        }
    }, [open])

    const handleSave = () => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
            setSavedSuccess(true)
            setTimeout(() => {
                setSavedSuccess(false)
                setOpen(false)
            }, 800)
        } catch (e) {
            console.error(e)
        }
    }

    const handleReset = async () => {
        if (await showConfirm('Kembalikan template ke format bawaan sistem?')) {
            setTemplates(DEFAULT_TEMPLATES)
            localStorage.removeItem(STORAGE_KEY)
        }
    }

    const insertVariable = (variable: string) => {
        if (activeTab === 'wa') {
            setTemplates((prev) => ({
                ...prev,
                waTemplate: prev.emailBody + ' ' + variable,
            }))
        } else {
            setTemplates((prev) => ({
                ...prev,
                emailBody: prev.emailBody + ' ' + variable,
            }))
        }
    }
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border-slate-200 flex items-center gap-2 shadow-xs h-11 px-4 transition-all"
                >
                    <Settings className="w-4 h-4 text-indigo-600" />
                    <span>Template Undangan</span>
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-2xl bg-white rounded-3xl max-h-[92vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-xsl font-bold text-slate-900 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-indigo-600" />
                        <span>Kustomisasi Template Undangan</span>
                    </DialogTitle>
                    <DialogDescription>
                        Atur format pesan WhatsApp dan Email yang dikirimkan kepada kandidat.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-2 space-y-4">
                    {/* Input Nama Perusahaan */}
                    <div>
                        <Label className="text-xs font-bold text-slate-700">
                            Nama Perusahaan / Divisi
                        </Label>
                        <Input
                            value={templates.companyName}
                            onChange={(e) =>
                                setTemplates((prev) => ({ ...prev, companyName: e.target.value }))
                            }
                            placeholder="Contoh: PT ..."
                            className="mt-1 text-xs rounded-xl"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">
                            Otomatis menggantikan variabel <code className="text-indigo-600 font-semibold">{'{perusahaan}'}</code> pada teks pesan.
                        </p>
                    </div>

                    {/* Tag Helper Variabel Dinamis */}
                    <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl">
                        <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1 mb-2">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            Klik variabel di bawah untuk menyisipkan ke dalam pesan:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                            {['{nama}', '{posisi}', '{link_ujian}', '{batas_waktu}', '{perusahaan}'].map((v) => (
                                <button key={v} type="button" onClick={() => insertVariable(v)}
                                    className="px-2.5 py-1 text-[11px] font-mono bg-white hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 rounded-lg text-slate-700 transition-colors shadow-2xs"
                                >
                                    + {v}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Tab WA vs Email */}
                    <div className="flex items-center gap-2 border-b border-slate-200 pt-2">
                        <button type="button"
                            onClick={() => setActiveTab('wa')}
                            className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${activeTab === 'wa'
                                ? 'border-emerald-600 text-emerald-700'
                                : 'border-transparent text-slate-400 hover:text-slate-600'
                                }`}
                        >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Pesan WhatsApp
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('email')}
                            className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${activeTab === 'email'
                                ? 'border-indigo-600 text-indigo-700'
                                : 'border-transparent text-slate-400 hover:text-slate-600'
                                }`}
                        >
                            <Mail className="w-3.5 h-3.5" />
                            Pesan Email
                        </button>
                    </div>

                    {/* Form Tab WhatsApp */}
                    {activeTab === 'wa' ? (
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">Isi Pesan WhatsApp</Label>
                            <textarea
                                rows={10}
                                value={templates.waTemplate}
                                onChange={(e) => setTemplates((prev) => ({ ...prev, waTemplate: e.target.value }))}
                                className="w-full text-xs font-mono p-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white leading-relaxed"
                            />
                        </div>
                    ) : (
                        // Form Tab Email
                        <div className="space-y-3">
                            <div>
                                <Label className="text-xs font-bold text-slate-700">Subjek Email</Label>
                                <Input value={templates.emailSubject}
                                    onChange={(e) => setTemplates((prev) => ({ ...prev, waTemplate: e.target.value }))}
                                    className="mt-1 text-xs rounded-xl"
                                />
                            </div>
                            <div>
                                <Label className="text-xs font-bold text-slate-700">Isi Body Email</Label>
                                <textarea
                                    rows={9}
                                    value={templates.emailBody}
                                    onChange={(e) => setTemplates((prev) => ({ ...prev, emailBody: e.target.value }))}
                                    className="w-full text-xs font-mono p-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white leading-relaxed"
                                />
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex items-center justify-between sm:justify-between border-t border-slate-100 pt-3">
                    <Button type="button" variant="ghost" onClick={handleReset} className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset Default
                    </Button>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                            className="rounded-xl text-xs"
                        >
                            Tutup
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSave}
                            disabled={savedSuccess}
                            className={`rounded-xl text-xs font-bold text-white flex items-center gap-1.5 ${savedSuccess ? 'bg-emerald-600 hover:bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-700'
                                }`}
                        >
                            {savedSuccess ? (
                                <>
                                    <Check className="w-3.5 h-3.5" />
                                    Tersimpan!
                                </>
                            ) : (
                                <>
                                    <Save className="w-3.5 h-3.5" />
                                    Simpan Template
                                </>
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}