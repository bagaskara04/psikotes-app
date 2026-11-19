import {NextResponse} from 'next/server'
import {supabase} from '@/lib/supabase'

export async function POST(
    request: Request,
    {params}: {params: Promise<{id: string}>}
) {
    try {
        const {id: packageId} = await params
        const body = await request.json()
        const {questions} = body

        if (!Array.isArray(questions) || questions.length === 0) {
            return NextResponse.json(
                {success: false, error: 'Daftar butir soal tidak boleh kosong'},
                {status: 400}
            )
        }

        // ambil nomor urut soal
        const {count} = await supabase
            .from('questions')
            .select('*', {count: 'exact', head: true})
            .eq('package_id', packageId)

        let currentOrder = (count || 0) + 1
        let insertedCount = 0

        // simpan setiap butir
        for (const q of questions) {
            if (!q.question_text || !q.options || q.options.length === 0) continue

            // simpan butir soal
            const {data: newQuestion, error: qError} = await supabase
                .from('questions')
                .insert([
                    {
                        package_id: packageId,
                        question_order: currentOrder,
                        question_text: q.question_text,
                        question_type: q.question_type || 'multiple_choice',
                        image_url: q.image_url || null,
                    },
                ])
                .select()
                .single()

            if (qError) throw qError
            
            // Simpan opsi jawaban
            const optionsToInsert = q.options.map((opt: any, idx: number) => ({
                question_id: newQuestion.id,
                option_label: opt.option_label || String.fromCharCode(65 + idx),
                option_text: opt.option_text,
                score_weight: opt.score_weight || 0,
                disc_category: opt.disc_category || null,
            }))

            const {error: optError} = await supabase
                .from('question_options')
                .insert(optionsToInsert)
            
            if (optError) throw optError

            currentOrder++
            insertedCount++
        }

        // update total question_count
        await supabase
            .from('test_packages')
            .update({question_count: currentOrder - 1})
            .eq('id', packageId)
        
        return NextResponse.json({
            success: true,
            message: `Berhasil mengimpor ${insertedCount} butir soal`,
            data: {importedCount: insertedCount},
        })
    } catch (err: any) {
        return NextResponse.json(
            {success: false, error: err.message || 'Gagal menyimpan soal massal'},
            {status: 500}
        )
    }
}