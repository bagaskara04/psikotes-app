import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAdminFromRequest, hashPassword } from '@/lib/admin-auth'

export async function POST(request: Request) {
    try {
        const authCheck = await getAdminFromRequest(request)
        if (!authCheck.isAuthorized || !authCheck.user) {
            return NextResponse.json(
                { success: false, error: authCheck.error || 'Sesi tidak valid' },
                { status: 401 }
            )
        }

        const user = authCheck.user
        const { password } = await request.json()

        if (!password || password.length < 6) {
            return NextResponse.json(
                { success: false, error: 'Password baru minimal harus 6 karakter' },
                { status: 400 }
            )
        }

        // 1. Hash password baru
        const hashedPassword = hashPassword(password)

        // 2. Simpan password terenkripsi langsung ke tabel mandiri admin_profiles
        const { error: dbError } = await supabase
            .from('admin_profiles')
            .update({
                password: hashedPassword,
                updated_at: new Date().toISOString(),
            })
            .eq('id', user.id)

        if (dbError) throw dbError

        return NextResponse.json({
            success: true,
            message: 'Password akun admin berhasil diperbarui',
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}
