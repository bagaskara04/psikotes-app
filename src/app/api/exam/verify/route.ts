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

        return NextResponse.json({ success: true, data: candidate })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}