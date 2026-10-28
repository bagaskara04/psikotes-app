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
