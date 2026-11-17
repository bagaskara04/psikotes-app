import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAdminFromRequest, hashPassword } from '@/lib/admin-auth'

// Helper: Cek apakah pemanggil adalah Super Admin
async function verifySuperAdmin(request: Request) {
    const authCheck = await getAdminFromRequest(request)
    if (!authCheck.isAuthorized || !authCheck.user) {
        return { isAuthorized: false, error: authCheck.error || 'Sesi tidak valid' }
    }

    if (authCheck.user.role !== 'superadmin') {
        return { isAuthorized: false, error: 'Hanya Super Admin yang berhak mengakses menu ini' }
    }

    return { isAuthorized: true, user: authCheck.user }
}

// GET: Ambil daftar seluruh staf admin
export async function GET(request: Request) {
    try {
        const authCheck = await verifySuperAdmin(request)
        if (!authCheck.isAuthorized) {
            return NextResponse.json(
                { success: false, error: authCheck.error },
                { status: 403 }
            )
        }

        const { data: admins, error } = await supabase
            .from('admin_profiles')
            .select('id, full_name, email, company_name, phone_number, role, created_at, updated_at')
            .order('created_at', { ascending: false })

        if (error) throw error

        return NextResponse.json({
            success: true,
            data: admins || [],
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}

// POST: Buat akun admin baru mandiri di tabel admin_profiles
export async function POST(request: Request) {
    try {
        const authCheck = await verifySuperAdmin(request)
        if (!authCheck.isAuthorized) {
            return NextResponse.json(
                { success: false, error: authCheck.error },
                { status: 403 }
            )
        }

        const body = await request.json()
        const { email, password, full_name, role, phone_number, company_name } = body

        if (!email || !password || !full_name) {
            return NextResponse.json(
                { success: false, error: 'Nama lengkap, email, dan password wajib diisi' },
                { status: 400 }
            )
        }

        if (password.length < 6) {
            return NextResponse.json(
                { success: false, error: 'Password minimal 6 karakter' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.trim().toLowerCase()

        // 1. Cek apakah email sudah terdaftar sebelumnya di admin_profiles
        const { data: existingAdmin } = await supabase
            .from('admin_profiles')
            .select('id')
            .ilike('email', normalizedEmail)
            .maybeSingle()

        if (existingAdmin) {
            return NextResponse.json(
                { success: false, error: 'Email tersebut sudah terdaftar sebagai staf admin' },
                { status: 400 }
            )
        }

        // 2. Hash password secara aman
        const hashedPassword = hashPassword(password)

        // 3. Simpan langsung ke tabel mandiri admin_profiles
        const { data: newProfile, error: insertError } = await supabase
            .from('admin_profiles')
            .insert([
                {
                    email: normalizedEmail,
                    full_name: full_name.trim(),
                    password: hashedPassword,
                    company_name: company_name || 'Perusahaan',
                    phone_number: phone_number || null,
                    role: role === 'superadmin' ? 'superadmin' : 'admin',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                },
            ])
            .select('id, full_name, email, company_name, phone_number, role, created_at')
            .single()

        if (insertError) throw insertError

        return NextResponse.json({
            success: true,
            message: 'Akun staf admin berhasil dibuat',
            data: newProfile,
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}
