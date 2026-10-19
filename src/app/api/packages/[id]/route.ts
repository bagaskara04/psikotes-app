import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params

        //Ambil paket tes, butir pertanyaan dan opsi jawaban
        const { data, error } = await supabase
            .from('test_packages')
            .select(`
                *, questions (
                id, question_order, question_text, question_type, image_url, question_options(
                id,
                option_label,
                option_text,
                score_weight,
                disc_category))`)
            .eq('id', id)
            .single()

        if (error) throw error

        return NextResponse.json({
            success: true,
            data
        })
    } catch (err: any) {
        return NextResponse.json(
            { success: false, error: err.message },
            { status: 404 }
        )
    }
}