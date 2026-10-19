import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
    try {
        const { data, error } = await supabase
            .from('test_packages')
            .select('*')
            .order('created_at', { ascending: true })

        if (error) throw error

        return NextResponse.json({
            success: true,
            data: data || []
        })
    } catch (err: any) {
        return NextResponse.json(
            { success: false, error: err.message },
            { status: 500 }
        )
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { title, category, description, duration_minutes } = body

        if (!title || !category) {
            return NextResponse.json(
                { success: false, error: 'Judul dan kategori wajib diisi' },
                { status: 400 }
            )
        }

        const { data, error } = await supabase
            .from('test_packages')
            .insert([
                {
                    title,
                    category,
                    description: description || '',
                    duration_minutes: duration_minutes || 30,
                    question_count: 0,
                }
            ])
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({
            success: true,
            message: 'Paket tes berhasil dibuat',
            data
        }, { status: 201 })
    } catch (err: any) {
        return NextResponse.json(
            { success: false, error: err.message },
            { status: 500 }
        )
    }
}

