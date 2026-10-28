import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// POST /api/packages/[id]/questions - Tambah soal baru beserta opsi jawaban
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: packageId } = await params
    const body = await request.json()
    const { question_text, question_type, image_url, options } = body

    if (!question_text || !options || options.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Teks soal dan pilihan opsi wajib diisi' },
        { status: 400 }
      )
    }

    // 1. Tentukan nomor urut soal berikutnya
    const { count } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('package_id', packageId)

    const nextOrder = (count || 0) + 1

    // 2. Simpan butir pertanyaan
    const { data: question, error: qError } = await supabase
      .from('questions')
      .insert([
        {
          package_id: packageId,
          question_order: nextOrder,
          question_text,
          question_type: question_type || 'multiple_choice',
          image_url: image_url || null,
        },
      ])
      .select()
      .single()

    if (qError) throw qError

    // 3. Simpan opsi-opsi jawaban
    const formattedOptions = options.map((opt: any, idx: number) => ({
      question_id: question.id,
      option_label: opt.option_label || String.fromCharCode(65 + idx), // A, B, C, D
      option_text: opt.option_text || '',
      score_weight: opt.score_weight || 0,
      disc_category: opt.disc_category || null,
    }))

    const { error: optError } = await supabase
      .from('question_options')
      .insert(formattedOptions)

    if (optError) throw optError

    // 4. Update jumlah soal di tabel test_packages
    await supabase
      .from('test_packages')
      .update({ question_count: nextOrder })
      .eq('id', packageId)

    return NextResponse.json(
      {
        success: true,
        message: 'Soal berhasil ditambahkan',
        data: question,
      },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    )
  }
}
