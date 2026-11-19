import {NextResponse} from 'next/server'
import {supabase} from '@/lib/supabase'

export async function DELETE (
    request: Request,
    {params}: {params: Promise<{id: string}>}
) {
    try {
        const {id: candidateId} = await params

        if (!candidateId) {
            return NextResponse.json(
                {success: false, error: 'ID kandidat tidak valid'},
                {status: 400}
            )
        }

        // hapus kandidat dan semua yang tergantung
        const {error} = await supabase
            .from('candidates')
            .delete()
            .eq('id', candidateId)

        if (error) throw error

        return NextResponse.json({
            success: true,
            message: 'Data kandidat dan seluruh riwayat asesmen berhasil dihapus',
        })
    } catch(err: any) {
        return NextResponse.json(
            {success: false, error: err.message},
            {status: 500}
        )
    }
}