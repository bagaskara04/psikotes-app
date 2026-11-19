import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const token = searchParams.get('token')

        if (!token) {
            return NextResponse.json({ success: false, error: 'Token tidak valid' }, { status: 400 })
        }

        // cari kandidat berdasarkan token
        const { data: candidate, error } = await supabase
            .from('candidates')
            .select(`
            id, full_name, email, target_position,
            candidate_sessions(
            id, status, started_at, expires_at,
            test_packages(
            id, title, category, description, duration_minutes, question_count))`)
            .eq('access_token', token)
            .single()

        if (error || !candidate) {
            return NextResponse.json({ success: false, error: 'Token ujian tidak ditemukan' }, { status: 404 })
        }

        // validasi apakah link masih bisa diakses
        const now = new Date()
        const sessions = candidate.candidate_sessions || []
        const isExpired = sessions.some((s: any) => {
            if (s.status === 'expired') return true
            if (s.expires_at && new Date(s.expires_at) < now && s.status !== 'completed') {
                return true
            }
            return false
        })

        if (isExpired) {
            // tandai sesi di db menjadi expired
            await supabase
                .from('candidate_sessions')
                .update({status: 'expired'})
                .eq('candidate_id', candidate.id)
                .neq('status', 'completed')

            return NextResponse.json({
                success: false,
                error: 'Tautan ujian ini telah kedaluwarsa karena telah melewati batas waktu pengerjaan. Silakan hubungi tim HR perusahaan.'
                },
                {status: 403}
            )
        }

        return NextResponse.json({ success: true, data: candidate })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}