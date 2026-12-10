'use client'

import React, { useEffect, useState } from 'react'
import {
    User,
    ShieldCheck,
    Building,
    Phone,
    Mail,
    Lock,
    Save,
    CheckCircle2,
    AlertCircle,
    Loader2,
    Crown,
    KeyRound,
    Users,
    UserPlus,
    Trash2,
    RotateCcw,
    Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { useSiteDialog } from '@/components/providers/site-dialog-provider'

export default function ProfilePage() {
    const { showAlert, showConfirm } = useSiteDialog()
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [savingPassword, setSavingPassword] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'staff'>('profile')

    const [profile, setProfile] = useState({
        id: '',
        email: '',
        full_name: '',
        company_name: '',
        phone_number: '',
        role: 'admin',
        created_at: '',
    })

    const [passwordForm, setPasswordForm] = useState({
        newPassword: '',
        confirmPassword: '',
    })

    // state manajemen staf admin
    const [staffList, setStaffList] = useState<any[]>([])
    const [loadingStaff, setLoadingStaff] = useState(false)
    const [openAddModal, setOpenAddModal] = useState(false)
    const [addingStaff, setAddingStaff] = useState(false)
    const [newStaffForm, setNewStaffForm] = useState({
        full_name: '',
        email: '',
        password: '',
        phone_number: '',
        company_name: '',
        role: 'admin',
    })

    useEffect(() => {
        fetchProfile()
    }, [])

    const fetchProfile = async () => {
        try {
            const token = localStorage.getItem('access_token')
            const res = await fetch('/api/profile', {
                headers: { Authorization: `Bearer ${token}` },
            })
            const json = await res.json()
            if (json.success) {
                setProfile(json.data)
                if (json.data.role === 'superadmin') {
                    fetchStaffList()
                }
            } else {
                // Fallback dari localStorage jika ada
                const local = localStorage.getItem('admin_user')
                if (local) {
                    const parsed = JSON.parse(local)
                    setProfile((prev) => ({ ...prev, ...parsed }))
                    if (parsed.role === 'superadmin') fetchStaffList()
                }
            }
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    const fetchStaffList = async () => {
        setLoadingStaff(true)
        try {
            const token = localStorage.getItem('access_token')
            const res = await fetch('/api/users', {
                headers: { Authorization: `Bearer ${token}` },
            })
            const json = await res.json()
            if (json.success) {
                setStaffList(json.data || [])
            }
        } catch (e) {
            console.error('Error fetching staff list:', e)
        } finally {
            setLoadingStaff(false)
        }
    }

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        setMessage(null)

        try {
            const token = localStorage.getItem('access_token')
            const res = await fetch('/api/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    full_name: profile.full_name,
                    company_name: profile.company_name,
                    phone_number: profile.phone_number,
                    role: profile.role,
                }),
            })

            const json = await res.json()
            if (json.success) {
                setMessage({ type: 'success', text: 'Profil berhasil diperbarui!' })
                // Sinkronisasi data di localStorage
                const local = localStorage.getItem('admin_user')
                if (local) {
                    const parsed = JSON.parse(local)
                    localStorage.setItem('admin_user', JSON.stringify({ ...parsed, ...profile }))
                }
                window.dispatchEvent(new Event('profileUpdated'))
            } else {
                setMessage({ type: 'error', text: json.error || 'Gagal memperbarui profil' })
            }
        } catch (err: any) {
            setMessage({ type: 'error', text: err.message || 'Terjadi kesalahan' })
        } finally {
            setSaving(false)
        }
    }

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault()
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setMessage({ type: 'error', text: 'Konfirmasi password baru tidak cocok' })
            return
        }

        setSavingPassword(true)
        setMessage(null)

        try {
            const token = localStorage.getItem('access_token')
            const res = await fetch('/api/profile/password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ password: passwordForm.newPassword }),
            })

            const json = await res.json()
            if (json.success) {
                setMessage({ type: 'success', text: 'Password berhasil diubah!' })
                setPasswordForm({ newPassword: '', confirmPassword: '' })
            } else {
                setMessage({ type: 'error', text: json.error || 'Gagal mengubah password' })
            }
        } catch (err: any) {
            setMessage({ type: 'error', text: err.message || 'Terjadi kesalahan' })
        } finally {
            setSavingPassword(false)
        }
    }

    const handleAddStaff = async (e: React.FormEvent) => {
        e.preventDefault()
        setAddingStaff(true)
        try {
            const token = localStorage.getItem('access_token')
            const res = await fetch('/api/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(newStaffForm),
            })

            const json = await res.json()
            if (json.success) {
                setMessage({ type: 'success', text: `Akun staf ${newStaffForm.full_name} berhasil dibuat!` })
                setOpenAddModal(false)
                setNewStaffForm({
                    full_name: '',
                    email: '',
                    password: '',
                    phone_number: '',
                    company_name: profile.company_name,
                    role: 'admin',
                })
                fetchStaffList()
            } else {
                void showAlert(json.error || 'Gagal menambahkan staf admin')
            }
        } catch (e: any) {
            void showAlert(e.message || 'Gagal menambahkan staf admin')
        } finally {
            setAddingStaff(false)
        }
    }

    const handleToggleRole = async (targetUser: any) => {
        const newRole = targetUser.role === 'superadmin' ? 'admin' : 'superadmin'
        const confirmChange = await showConfirm(
            `Ubah peran ${targetUser.full_name} menjadi ${newRole === 'superadmin' ? 'Super Admin' : 'HR Admin'}?`
        )
        if (!confirmChange) return

        try {
            const token = localStorage.getItem('access_token')
            const res = await fetch(`/api/users/${targetUser.id}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ role: newRole }),
            })
            const json = await res.json()
            if (json.success) {
                fetchStaffList()
            } else {
                void showAlert(json.error || 'Gagal mengubah role')
            }
        } catch (e: any) {
            void showAlert(e.message)
        }
    }

    const handleDeleteStaff = async (targetUser: any) => {
        if (targetUser.id === profile.id) {
            void showAlert('Anda tidak dapat menghapus akun Anda sendiri.')
            return
        }

        const confirmDelete = await showConfirm(
            `Cabut akses dan hapus akun admin "${targetUser.full_name}"`
        )
        if (!confirmDelete) return

        try {
            const token = localStorage.getItem('access_token')
            const res = await fetch(`/api/users/${targetUser.id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            })
            const json = await res.json()
            if (json.success) {
                fetchStaffList()
            } else {
                void showAlert(json.error || 'Gagal menghapus admin')
            }
        } catch (e: any) {
            void showAlert(e.message)
        }
    }

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
        )
    }

    const isSuperAdmin = profile.role === 'superadmin'

    return (
        <div className="p-6 sm:p-10 max-w-5xl mx-auto space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Profil Pengguna</h1>
                <p className="text-sm text-slate-500 mt-1">
                    Kelola informasi personal akun, nama instansi, keamanan sandi, dan manajemen staf.
                </p>
            </div>

            {/* Alert Notifikasi */}
            {message && (
                <div
                    className={`p-4 rounded-2xl flex items-center gap-3 text-sm font-medium ${message.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                >
                    {message.type === 'success' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <span>{message.text}</span>
                </div>
            )}

            {/* Kartu Ringkasan Akun */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white flex items-center justify-center text-2xl font-black shadow-lg shadow-indigo-500/20">
                        {profile.full_name?.substring(0, 2).toUpperCase() || 'AD'}
                    </div>
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h2 className="text-xl font-bold text-slate-900">{profile.full_name}</h2>
                            {isSuperAdmin ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                                    <Crown className="w-3.5 h-3.5 text-amber-600" />
                                    Super Admin
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                                    HR Admin
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 text-slate-400" /> {profile.email}
                            <span>•</span>
                            <Building className="w-3.5 h-3.5 text-slate-400" /> {profile.company_name}
                        </p>
                    </div>
                </div>

                {/* Info Tambahan Hak Akses */}
                <div className="text-left sm:text-right bg-slate-50 sm:bg-transparent p-4 sm:p-0 rounded-2xl w-full sm:w-auto">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold block">
                        Tingkat Akses
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                        {isSuperAdmin
                            ? 'Akses Penuh Seluruh Sistem & Konfigurasi'
                            : 'Manajemen Ujian, Soal & Kandidat'}
                    </span>
                </div>
            </div>

            {/* Tab Navigasi */}
            <div className="flex border-b border-slate-200 gap-6">
                <button
                    onClick={() => { setActiveTab('profile'); setMessage(null); }}
                    className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${activeTab === 'profile'
                        ? 'border-indigo-600 text-indigo-600'
                        : 'border-transparent text-slate-400 hover:text-slate-600'
                        }`}
                >
                    <User className="w-4 h-4" />
                    Informasi Akun
                </button>

                <button
                    onClick={() => { setActiveTab('security'); setMessage(null); }}
                    className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${activeTab === 'security'
                        ? 'border-indigo-600 text-indigo-600'
                        : 'border-transparent text-slate-400 hover:text-slate-600'
                        }`}
                >
                    <KeyRound className="w-4 h-4" />
                    Keamanan & Sandi
                </button>

                {isSuperAdmin && (
                    <button
                        onClick={() => { setActiveTab('staff'); setMessage(null); fetchStaffList(); }}
                        className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${activeTab === 'staff'
                            ? 'border-amber-600 text-amber-700'
                            : 'border-transparent text-slate-400 hover:text-slate-600'
                            }`}
                    >
                        <Crown className="w-4 h-4 text-amber-500" />
                        <span>Manajemen Staf Admin</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800">
                            {staffList.length}
                        </span>
                    </button>
                )}
            </div>

            {/* Konten Tab 1: Edit Informasi Akun */}
            {activeTab === 'profile' && (
                <form onSubmit={handleUpdateProfile} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">Nama Lengkap</Label>
                            <Input
                                type="text"
                                value={profile.full_name}
                                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                                required
                                className="rounded-xl border-slate-200"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">Nama Perusahaan / Organisasi</Label>
                            <Input
                                type="text"
                                value={profile.company_name}
                                onChange={(e) => setProfile({ ...profile, company_name: e.target.value })}
                                required
                                className="rounded-xl border-slate-200"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">Alamat Email</Label>
                            <Input
                                type="email"
                                value={profile.email}
                                disabled
                                className="rounded-xl border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                            />
                            <p className="text-[11px] text-slate-400">Email akun dikelola melalui otentikasi Supabase.</p>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">Nomor Telepon / WhatsApp</Label>
                            <input
                                type="text"
                                placeholder="Contoh: 08123456789"
                                value={profile.phone_number}
                                onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })}
                                className="rounded-xl border-slate-200"
                            />
                        </div>

                        {/* Edit Role */}
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">
                                Peran & Hak Akses Akun
                            </Label>
                            <select value={profile.role} onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                                className="w-full h-9 px-3.5 rounded-xl border border-slate-200 bg-shite text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all cursor-pointer"
                            >
                                <option value="admin">HR Admin</option>
                                <option value="superadmin">Super Admin</option>
                            </select>
                            <p className="text-[11px] text-slate-400">
                                Pilih tingkatan hak akses untuk akun ini
                            </p>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex justify-end">
                        <Button
                            type="submit"
                            disabled={saving}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl px-6 py-2.5 text-xs flex items-center gap-2 shadow-md shadow-indigo-600/20"
                        >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
                        </Button>
                    </div>
                </form>
            )}

            {/* Konten Tab 2: Keamanan & Ganti Sandi */}
            {activeTab === 'security' && (
                <form onSubmit={handleUpdatePassword} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
                    <div className="max-w-md space-y-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">Password Baru</Label>
                            <Input
                                type="password"
                                placeholder="Minimal 6 karakter"
                                value={passwordForm.newPassword}
                                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                required
                                className="rounded-xl border-slate-200"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700">Konfirmasi Password Baru</Label>
                            <Input
                                type="password"
                                placeholder="Ulangi password baru"
                                value={passwordForm.confirmPassword}
                                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                required
                                className="rounded-xl border-slate-200"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex justify-start">
                        <Button
                            type="submit"
                            disabled={savingPassword}
                            className="bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl px-6 py-2.5 text-xs flex items-center gap-2 shadow-md"
                        >
                            {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                            <span>{savingPassword ? 'Memperbarui...' : 'Perbarui Password Akun'}</span>
                        </Button>
                    </div>
                </form>
            )}

            {/* Konten Tab 3: Manajemen Staf Admin (khusu superadmin) */}
            {activeTab === 'staff' && isSuperAdmin && (
                <div className="space-y-6">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                    <Users className="w-5 h-5 text-indigo-600" />
                                    Daftar Pengguna & Staf Admin
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Kelola staf rekrutmen yang memiliki hak akses login ke sistem ini.
                                </p>
                            </div>

                            {/* Modal Tambah Admin Baru */}
                            <Dialog open={openAddModal} onOpenChange={setOpenAddModal}>
                                <DialogTrigger asChild>
                                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-indigo-600/20">
                                        <UserPlus className="w-4 h-4" />
                                        <span>Undang / Tambah Admin</span>
                                    </Button>
                                </DialogTrigger>

                                <DialogContent className="sm:max-w-md bg-white rounded-3xl p-6 sm:p-7">
                                    <DialogHeader>
                                        <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                            <UserPlus className="w-5 h-5 text-indigo-600" />
                                            Tambah Akun Admin Baru
                                        </DialogTitle>
                                    </DialogHeader>

                                    <form onSubmit={handleAddStaff} className="space-y-4 mt-2">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs font-bold text-slate-700">Nama Lengkap</Label>
                                            <Input
                                                type="text"
                                                placeholder="Contoh: Budi Santoso"
                                                required
                                                value={newStaffForm.full_name}
                                                onChange={(e) => setNewStaffForm({ ...newStaffForm, full_name: e.target.value })}
                                                className="rounded-xl border-slate-200"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label className="text-xs font-bold text-slate-700">Alamat Email</Label>
                                            <Input
                                                type="email"
                                                placeholder="staf@perusahaan.com"
                                                required
                                                value={newStaffForm.email}
                                                onChange={(e) => setNewStaffForm({ ...newStaffForm, email: e.target.value })}
                                                className="rounded-xl border-slate-200"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label className="text-xs font-bold text-slate-700">Password Sementara</Label>
                                            <Input
                                                type="password"
                                                placeholder="Minimal 6 karakter"
                                                required
                                                value={newStaffForm.password}
                                                onChange={(e) => setNewStaffForm({ ...newStaffForm, password: e.target.value })}
                                                className="rounded-xl border-slate-200"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label className="text-xs font-bold text-slate-700">
                                                No. WhatsApp / HP
                                            </Label>
                                            <Input
                                                type="text"
                                                placeholder="08xxxxxxxxx"
                                                value={newStaffForm.phone_number}
                                                onChange={(e) => setNewStaffForm({ ...newStaffForm, phone_number: e.target.value })}
                                                className="rounded-xl border-slate-200"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label className="text-xs font-bold text-slate-700">Hak Akses (Role)</Label>
                                            <select
                                                value={newStaffForm.role}
                                                onChange={(e) => setNewStaffForm({ ...newStaffForm, role: e.target.value })}
                                                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                                            >
                                                <option value="admin">HR Admin</option>
                                                <option value="superadmin">Super Admin</option>
                                            </select>
                                        </div>

                                        <div className="pt-3 flex justify-end gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setOpenAddModal(false)}
                                                className="rounded-xl text-xs"
                                            >
                                                Batal
                                            </Button>
                                            <Button
                                                type="submit"
                                                disabled={addingStaff}
                                                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
                                            >
                                                {addingStaff ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Buat Akun'}
                                            </Button>
                                        </div>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </div>

                        {/* Tabel Pengguna Staf */}
                        {loadingStaff ? (
                            <div className="py-12 flex justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            </div>
                        ) : staffList.length === 0 ? (
                            <div className="py-8 text-center text-slate-400 text-xs">
                                Belum ada data staf admin tambahan.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs text-slate-700">
                                    <thead>
                                        <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                            <th className="py-3 px-3">Nama & Email</th>
                                            <th className="py-3 px-3">Perusahaan /</th>
                                            <th className="py-3 px-3">Peran Akses</th>
                                            <th className="py-3 px-3">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {staffList.map((user) => {
                                            const isSelf = user.id === profile.id
                                            return (
                                                <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                                                    <td className="py-3.5 px-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0">
                                                                {user.full_name?.substring(0, 2).toUpperCase() || 'AD'}
                                                            </div>
                                                            <div>
                                                                <div className="font-bold text-slate-900 flex items-center gap-2">
                                                                    <span>{user.full_name}</span>
                                                                    {isSelf && (
                                                                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                                                                            Anda
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="text-[11px] text-slate-400 mt-0.5">
                                                                    {user.email || '-'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-3">
                                                        <p className="font-semibold text-slate-800">{user.company_name || '-'}</p>
                                                        <p className="text-[11px] text-slate-400 mt-0.5">{user.phone_number || '-'}</p>
                                                    </td>

                                                    <td className="py-3.5 px-3">
                                                        {user.role === 'superadmin' ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
                                                                <Crown className="w-3 h-3 text-amber-600" />
                                                                Superadmin
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                <ShieldCheck className="w-3 h-3 text-indigo-600" /> HR Admin
                                                            </span>
                                                        )}
                                                    </td>

                                                    <td className="py-3.5 py-3 text-right">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            {/* Tombol Toggle Role */}
                                                            <button
                                                                onClick={() => handleToggleRole(user)}
                                                                title="Ubah Role (Admin / Super Admin)"
                                                                className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 transition-colors flex items-center gap-1"
                                                            >
                                                                <RotateCcw className="w-3 h-3 text-slate-400" />
                                                                <span>Ganti Role</span>
                                                            </button>

                                                            {/* Tombol Hapus */}
                                                            {!isSelf && (
                                                                <button
                                                                    onClick={() => handleDeleteStaff(user)}
                                                                    title="Cabut Akses admin"
                                                                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            )}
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
            )}
        </div>
    )
}