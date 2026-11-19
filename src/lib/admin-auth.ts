import crypto from 'crypto'
import { supabase } from '@/lib/supabase'

// Hash password menggunakan PBKDF2 bawaan Node.js (Aman, Salted, zero-dependency)
export function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex')
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex')
    return `${salt}:${hash}`
}

// Verifikasi password (juga mendukung fallback plain-text jika diedit manual di database)
export function verifyPassword(password: string, storedHash: string): boolean {
    if (!storedHash) return false
    if (!storedHash.includes(':')) {
        return password === storedHash
    }
    const [salt, originalHash] = storedHash.split(':')
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex')
    return hash === originalHash
}

// Buat token sesi aman untuk admin
export function generateAdminToken(admin: any): string {
    const payload = {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        t: Date.now(),
    }
    const base = Buffer.from(JSON.stringify(payload)).toString('base64url')
    return `admin_${admin.id}_${base}`
}

// Helper untuk otentikasi request di API
export async function getAdminFromRequest(request: Request): Promise<{
    isAuthorized: boolean
    user?: any
    error?: string
}> {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
        return { isAuthorized: false, error: 'Token otentikasi tidak ditemukan' }
    }

    // 1. Cek apakah token kustom admin_profiles
    if (token.startsWith('admin_')) {
        const parts = token.split('_')
        const adminId = parts[1]

        if (!adminId) {
            return { isAuthorized: false, error: 'Format token admin tidak valid' }
        }

        const { data: admin, error } = await supabase
            .from('admin_profiles')
            .select('*')
            .eq('id', adminId)
            .single()

        if (error || !admin) {
            return { isAuthorized: false, error: 'Akun admin tidak ditemukan atau telah dicabut' }
        }

        return { isAuthorized: true, user: admin }
    }

    // 2. Fallback: Cek token Supabase Auth bawaan (untuk akun developer)
    try {
        const { data: { user }, error: userError } = await supabase.auth.getUser(token)
        if (userError || !user) {
            return { isAuthorized: false, error: 'Sesi login telah kedaluwarsa' }
        }

        const { data: profile } = await supabase
            .from('admin_profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle()

        const mergedUser = {
            id: user.id,
            email: user.email,
            full_name: profile?.full_name || 'Admin User',
            company_name: profile?.company_name || 'Perusahaan',
            phone_number: profile?.phone_number || '',
            role: profile?.role || 'admin',
        }

        return { isAuthorized: true, user: mergedUser }
    } catch (e: any) {
        return { isAuthorized: false, error: e.message || 'Gagal memvalidasi sesi' }
    }
}
