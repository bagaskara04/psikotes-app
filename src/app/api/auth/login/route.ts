import {NextResponse} from 'next/server'
import {supabase} from '@/lib/supabase'

export async function POST(request: Request) {
    try {
        const {email, password} = await request.json()

        if (!email || !password) {
            return NextResponse.json(
                {success: false, error: 'Email dan password wajib diisi'},
                {status: 400}
            )
        }

        // Verifikasi kredensial
        const {data: authData, error: authError} = await supabase.auth.signInWithPassword({
            email,
            password,
        })

        if (authError || !authData.user) {
            return NextResponse.json(
                {success: false, error: 'Email atau password salah'},
                {status: 401}
            )
        }

        // ambil data profil
        const {data: profile} = await supabase
            .from('admin_profiles')
            .select('full_name, company_name, role')
            .eq('id', authData.user.id)
            .single()

        // fallback penggabungan data user dan token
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
            message: 'Login berhasil',
            data: {
                user: adminUser,
                access_token: token,
                refresh_token: authData.session?.refresh_token || null,
            },
        })
    } catch (err: any) {
        return NextResponse.json(
            {success: false, error: err.message || 'Terjadi kesalahan pada server'},
            {status: 500}
        )
    }
}