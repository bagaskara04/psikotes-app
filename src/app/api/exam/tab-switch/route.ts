import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
    try {
        const { token } = await request.json()

        // cari session id dari token kandidat
        const { data: candidate } = await supabase
            .from('candidates')
            .select('id, candidate_sessions(id, tab_switch_count)')
            .eq('access_token', token)
            .single()

        const session = candidate?.candidate_sessions?.[0]
        if (!session) {
            return NextResponse.json({ success: false, error: 'Sesi tidak ditemukan' }, { status: 404 })
        }

        // Tambahkan 1 pelanggaran
        const newCount = (session.tab_switch_count || 0) + 1
        await supabase
            .from('candidate_sessions')
            .update({ tab_switch_count: newCount })
            .eq('id', session.id)

        return NextResponse.json({
            success: true,
            message: 'Pelanggaran dicatat',
            current_violations: newCount
        })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}