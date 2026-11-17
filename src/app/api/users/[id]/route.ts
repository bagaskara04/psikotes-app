import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAdminFromRequest } from '@/lib/admin-auth'

async function verifySuperAdmin(request: Request) {
    const authCheck = await getAdminFromRequest(request)
    if (!authCheck.isAuthorized || !authCheck.user) {
        return { isAuthorized: false, error: authCheck.error || 'Sesi tidak valid' }
    }

    if (authCheck.user.role !== 'superadmin') {
        return { isAuthorized: false, error: 'Akses terbatas untuk Super Admin' }
    }

    return { isAuthorized: true, currentUserId: authCheck.user.id }
}

// PATCH: Ubah Role (admin <-> superadmin)
export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const authCheck = await verifySuperAdmin(request)
        if (!authCheck.isAuthorized) {
            return NextResponse.json({ success: false, error: authCheck.error }, { status: 403 })
        }

        const { id: targetId } = await params
        const { role } = await request.json()

        if (!role || !['admin', 'superadmin'].includes(role)) {
            return NextResponse.json({ success: false, error: 'Role tidak valid' }, { status: 400 })
        }

        const { data: updated, error } = await supabase
            .from('admin_profiles')
            .update({ role, updated_at: new Date().toISOString() })
            .eq('id', targetId)
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({
            success: true,
            message: 'Role admin berhasil diperbarui',
            data: updated,
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}

// DELETE: Hapus / Cabut akses admin
export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const authCheck = await verifySuperAdmin(request)
        if (!authCheck.isAuthorized) {
            return NextResponse.json({ success: false, error: authCheck.error }, { status: 403 })
        }

        const { id: targetId } = await params

        // Cegah menghapus akun sendiri
        if (targetId === authCheck.currentUserId) {
            return NextResponse.json(
                { success: false, error: 'Anda tidak dapat menghapus akun Anda sendiri' },
                { status: 400 }
            )
        }

        const { error } = await supabase
            .from('admin_profiles')
            .delete()
            .eq('id', targetId)

        if (error) throw error

        return NextResponse.json({
            success: true,
            message: 'Akses staf admin berhasil dicabut',
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}
