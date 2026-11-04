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

// Edit Package
export async function PATCH(
    request: Request,
    {params}: {params: Promise<{id: string}>}
) {
    try {
        const {id} = await params
        const body = await request.json()
        const {title, category, description, duration_minutes, question_count} = body

        const updateData: any = {}
        if (title !== undefined) updateData.title = title
        if (category !== undefined) updateData.category = category
        if (description !== undefined) updateData.description = description
        if (duration_minutes !== undefined) updateData.duration_minutes = Number(duration_minutes)
        if (question_count !== undefined) updateData.question_count = Number(question_count)

        const {data, error} = await supabase
            .from('test_packages')
            .update(updateData)
            .eq('id', id)
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({
            success: true,
            message: 'Paket tes berhasil diperbarui',
            data
        })
    } catch (err: any) {
        return NextResponse.json(
            {success: false, error: err.message},
            {status: 500}
        )
    }
}