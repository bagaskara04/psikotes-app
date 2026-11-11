import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { session_id, question_id, selected_disc_most, selected_disc_least } = body
        const selected_option_id = body.selected_option_id || body.option_id

        if (!session_id || !question_id) {
            return NextResponse.json(
                { success: false, error: 'Session ID dan Question ID wajib diisi' },
                { status: 400 }
            )
        }

        // cek jawaban disimpan
        const { data: existingAnswer } = await supabase
            .from('candidate_answers')
            .select('id')
            .eq('session_id', session_id)
            .eq('question_id', question_id)
            .maybeSingle()

        if (existingAnswer) {
            // update jawaban yang sudah ada
            const { error } = await supabase
                .from('candidate_answers')
                .update({
                    selected_option_id,
                    selected_disc_most: selected_disc_most || null,
                    selected_disc_least: selected_disc_least || null,
                })
                .eq('id', existingAnswer.id)
            if (error) throw error
        } else {
            // simpan jawaban baru
            const { error } = await supabase.from('candidate_answers').insert([
                {
                    session_id,
                    question_id,
                    selected_option_id,
                    selected_disc_most: selected_disc_most || null,
                    selected_disc_least: selected_disc_least || null,
                },
            ])

            if (error) throw error
        }

        return NextResponse.json({ success: true, message: 'Jawaban Tersimpan' })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}
