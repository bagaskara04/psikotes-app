import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { verifyPassword, generateAdminToken } from '@/lib/admin-auth'

export async function POST(request: Request) {
    try {
        const { email, password } = await request.json()

        if (!email || !password) {
            return NextResponse.json(
                { success: false, error: 'Email dan password wajib diisi' },
                { status: 400 }
            )
        }

        const normalizedEmail = email.trim().toLowerCase()

        // 1. Cek langsung ke tabel mandiri admin_profiles
        const { data: admin } = await supabase
            .from('admin_profiles')
            .select('*')
            .ilike('email', normalizedEmail)
            .maybeSingle()

        if (admin && admin.password) {
            const isPasswordMatch = verifyPassword(password, admin.password)

            if (isPasswordMatch) {
                const token = generateAdminToken(admin)

                const adminUser = {
                    id: admin.id,
                    email: admin.email,
                    full_name: admin.full_name,
                    company_name: admin.company_name || 'Perusahaan',
                    role: admin.role || 'admin',
                }

                return NextResponse.json({
                    success: true,
                    message: 'Login berhasil',
                    data: {
                        user: adminUser,
                        access_token: token,
                    },
                })
            }
        }

        // 2. Fallback: Cek ke Supabase Auth (untuk akun Developer / Pengembang)
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
        })

        if (!authError && authData.user) {
            const { data: profile } = await supabase
                .from('admin_profiles')
                .select('full_name, company_name, role')
                .eq('id', authData.user.id)
                .maybeSingle()

            const adminUser = {
                id: authData.user.id,
                email: authData.user.email,
                full_name: profile?.full_name || 'Recruitment Team',
                company_name: profile?.company_name || 'Perusahaan',
                role: profile?.role || 'HR Admin',
            }

            const token = authData.session?.access_token || `session_${authData.user.id}`

            return NextResponse.json({
                success: true,
                message: 'Login berhasil (Akun Pengembang)',
                data: {
                    user: adminUser,
                    access_token: token,
                    refresh_token: authData.session?.refresh_token || null,
                },
            })
        }

        // Jika kedua metode gagal
        return NextResponse.json(
            { success: false, error: 'Email atau password salah' },
            { status: 401 }
        )
    } catch (err: any) {
        return NextResponse.json(
            { success: false, error: err.message || 'Terjadi kesalahan pada server' },
            { status: 500 }
        )
    }
}
