import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
    try{
        const {token} = await request.json()

        if (!token) {
            return NextResponse.json({success: false, error: 'Token tidak valid'}, {status: 400})
        }

        // cari kandidat dan sesi ujian
        const {data: candidate, error: candError} = await supabase
            .from('candidates')
            .select(`
                id, full_name, email, target_position, access_token,
                candidate_sessions(
                    id, package_id, status, started_at, 
                    test_packages(
                        id, title, category, description, duration_minutes, question_count
                        )
                        )
                `)
            .eq('access_token', token)
            .single()

        if (candError || !candidate) {
            return NextResponse.json({success: false, error: 'Kandidat tidak ditemukan'}, {status: 404})
        }

        const sessions = candidate.candidate_sessions || []
        const packageIds = sessions.map((s: any) => s.package_id)

        // Ambil seluruh butir pertanyaan dan opsi (tanpa kunci jawaban)
        const {data: questions, error: qError} = await supabase
            .from('questions')
            .select(`
                id, package_id, question_order, question_text, question_type, image_url,
                question_options(
                id, option_label, option_text, disc_category)`)
            .in('package_id', packageIds)
            .order('question_order', {ascending: true})
        
        if (qError) throw qError

        // update status sesi menjadi in_progress jika baru mulai
        const now = new Date().toISOString()
        for (const sess of sessions) {
            if (sess.status === 'invited') {
                await supabase
                    .from('candidate_sessions')
                    .update({status: 'in_progress', started_at:now})
                    .eq('id', sess.id)
            }
        }
        
        return NextResponse.json({
            success: true,
            data: {
                candidate: {
                    full_name: candidate.full_name,
                    target_position: candidate.target_position,
                },
                sessions,
                questions: questions || [],
            },
        })
    } catch (err: any) {
        return NextResponse.json({success: false, error: err.message}, {status: 500})
    }
}