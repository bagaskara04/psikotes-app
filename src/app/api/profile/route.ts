import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAdminFromRequest } from '@/lib/admin-auth'

// GET: ambil detail profil user login
export async function GET(request: Request) {
    try {
        const authCheck = await getAdminFromRequest(request)
        if (!authCheck.isAuthorized || !authCheck.user) {
            return NextResponse.json(
                { success: false, error: authCheck.error || 'Sesi tidak valid' },
                { status: 401 }
            )
        }

        const user = authCheck.user

        return NextResponse.json({
            success: true,
            data: {
                id: user.id,
                email: user.email,
                full_name: user.full_name || 'Admin User',
                company_name: user.company_name || 'Perusahaan',
                phone_number: user.phone_number || '',
                role: user.role || 'admin',
                created_at: user.created_at || new Date().toISOString(),
            },
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}

// PUT: simpan pembaruan profil
export async function PUT(request: Request) {
    try {
        const authCheck = await getAdminFromRequest(request)
        if (!authCheck.isAuthorized || !authCheck.user) {
            return NextResponse.json(
                { success: false, error: authCheck.error || 'Sesi tidak valid' },
                { status: 401 }
            )
        }

        const user = authCheck.user
        const body = await request.json()
        const { full_name, company_name, phone_number, role } = body

        if (!full_name) {
            return NextResponse.json(
                { success: false, error: 'Nama lengkap wajib diisi' },
                { status: 400 }
            )
        }

        const updatePayload: any = {
            full_name,
            company_name: company_name || 'Perusahaan',
            phone_number: phone_number || null,
            updated_at: new Date().toISOString(),
        }

        // Simpan role jika disertakan
        if (role && (role === 'admin' || role === 'superadmin')) {
            updatePayload.role = role
        }

        const { data: updatedProfile, error: updateError } = await supabase
            .from('admin_profiles')
            .update(updatePayload)
            .eq('id', user.id)
            .select()
            .single()

        if (updateError) throw updateError

        return NextResponse.json({
            success: true,
            message: 'Profil berhasil diperbarui',
            data: updatedProfile,
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}
