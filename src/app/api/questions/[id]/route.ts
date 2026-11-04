import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: questionId } = await params

    // 1. Ambil package_id sebelum dihapus untuk update question_count
    const { data: question, error: getError } = await supabase
      .from('questions')
      .select('package_id')
      .eq('id', questionId)
      .single()

    if (getError || !question) {
      return NextResponse.json(
        { success: false, error: 'Soal tidak ditemukan' },
        { status: 404 }
      )
    }

    // 2. Hapus soal (opsi akan terhapus secara CASCADE)
    const { error: delError } = await supabase
      .from('questions')
      .delete()
      .eq('id', questionId)

    if (delError) throw delError

    // 3. Hitung ulang sisa soal dan update di test_packages
    const { count } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('package_id', question.package_id)

    await supabase
      .from('test_packages')
      .update({ question_count: count || 0 })
      .eq('id', question.package_id)

    return NextResponse.json({
      success: true,
      message: 'Soal berhasil dihapus',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  {params}: {params: Promise<{id: string}>}
) {
  try {
    const {id: questionId} = await params
    const body = await request.json()
    const {question_text, question_type, image_url, options} = body

    if (!question_text) {
      return NextResponse.json(
        {success: false, error: 'Teks butir soal wajib diisi'},
        {status: 400}
      )
    }

    // update data pertanyaan di tabel
    const {error: qError} = await supabase
      .from('questions')
      .update({
        question_text,
        question_type: question_type || 'multiple_choice',
        image_url: image_url || null,
      })
      .eq('id', questionId)

    if (qError) throw qError

    // update masing masing opsi pilihan jawaban
    if (options && Array.isArray(options)) {
      for(let i = 0; i< options.length; i++) {
        const opt = options[i]
        const optData = {
          option_label: opt.option_label || String.fromCharCode(65 + i), // Default A, B, C, D
          option_text: opt.option_text || '',
          score_weight: opt.score_weight || 0,
          disc_category: opt.disc_category || null,
        }

        if (opt.id) {
          await supabase
            .from('question_options')
            .update(optData)
            .eq('id', opt.id)
        } else {
          await supabase
            .from('question_options')
            .insert({
              question_id: questionId,
              ...optData,
            })
        }
      } 
    }

    return NextResponse.json({
      success: true,
      message: 'Butir soal berhasil diperbarui',
    })
  } catch (err: any) {
    return NextResponse.json(
      {success: false, error: err.message},
      {status: 500}
    )
  }
}
