import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: candidateId } = await params

        if (!candidateId) {
            return NextResponse.json(
                { success: false, error: 'ID kandidat tidak valid' },
                { status: 400 }
            )
        }

        // 1. Ambil data kandidat
        const { data: candidate, error: candError } = await supabase
            .from('candidates')
            .select('id, full_name, email, phone_number, target_position, created_at')
            .eq('id', candidateId)
            .single()

        if (candError || !candidate) {
            return NextResponse.json(
                { success: false, error: 'Kandidat tidak ditemukan' },
                { status: 404 }
            )
        }

        // 2. Ambil semua sesi ujian kandidat
        const { data: sessions, error: sessError } = await supabase
            .from('candidate_sessions')
            .select(`
                id, package_id, status, tab_switch_count, total_score, result_summary, started_at, submitted_at,
                test_packages (id, title, category, duration_minutes, question_count)
            `)
            .eq('candidate_id', candidateId)
            .order('created_at', { ascending: true })

        if (sessError) throw sessError

        // 3. Ambil detail butir soal dan jawaban untuk tiap sesi
        const packagesData = []

        for (const session of sessions || []) {
            const pkg = (Array.isArray(session.test_packages)
                ? session.test_packages[0]
                : session.test_packages) as any

            // Ambil semua soal dan opsinya di paket ini
            const { data: questions, error: qError } = await supabase
                .from('questions')
                .select(`
                    id, question_order, question_text, image_url, question_type,
                    question_options (id, option_label, option_text, score_weight, disc_category)
                `)
                .eq('package_id', session.package_id)
                .order('question_order', { ascending: true })

            if (qError) throw qError

            // Ambil seluruh jawaban kandidat di sesi ini
            const { data: answers, error: ansError } = await supabase
                .from('candidate_answers')
                .select('id, question_id, selected_option_id, selected_disc_most, selected_disc_least')
                .eq('session_id', session.id)

            if (ansError) throw ansError

            const answerMap = new Map<string, any>()
            ;(answers || []).forEach((ans) => {
                answerMap.set(ans.question_id, ans)
            })

            let correctCount = 0
            let incorrectCount = 0
            let answeredCount = 0

            const questionsWithAnswers = (questions || []).map((q) => {
                const ans = answerMap.get(q.id)
                const options = (q.question_options || []).map((opt: any) => ({
                    id: opt.id,
                    option_label: opt.option_label,
                    option_text: opt.option_text,
                    score_weight: opt.score_weight || 0,
                    disc_category: opt.disc_category,
                    is_correct_option: (opt.score_weight || 0) > 0,
                    is_candidate_selected: opt.id === ans?.selected_option_id,
                }))

                // Urutkan opsi A, B, C, D...
                options.sort((a: any, b: any) =>
                    (a.option_label || '').localeCompare(b.option_label || '')
                )

                const selectedOption = options.find((opt: any) => opt.is_candidate_selected)
                const correctOption = options.find((opt: any) => opt.is_correct_option)

                const isAnswered = !!selectedOption || !!ans?.selected_disc_most
                if (isAnswered) answeredCount++

                let status: 'correct' | 'incorrect' | 'unanswered' = 'unanswered'
                if (pkg?.category === 'Kepribadian') {
                    // DISC Personality test
                    status = isAnswered ? 'correct' : 'unanswered'
                } else {
                    // Kognitif / Technical
                    if (!isAnswered) {
                        status = 'unanswered'
                    } else if (selectedOption && selectedOption.is_correct_option) {
                        status = 'correct'
                        correctCount++
                    } else {
                        status = 'incorrect'
                        incorrectCount++
                    }
                }

                return {
                    id: q.id,
                    order: q.question_order,
                    text: q.question_text,
                    image_url: q.image_url,
                    question_type: q.question_type,
                    options,
                    selected_option: selectedOption || null,
                    correct_option: correctOption || null,
                    selected_disc_most: ans?.selected_disc_most || null,
                    selected_disc_least: ans?.selected_disc_least || null,
                    status,
                }
            })

            const totalQ = questionsWithAnswers.length
            packagesData.push({
                session_id: session.id,
                package_id: session.package_id,
                title: pkg?.title || 'Paket Ujian',
                category: pkg?.category || 'Kognitif',
                duration_minutes: pkg?.duration_minutes || 30,
                status: session.status,
                total_score: session.total_score,
                tab_switch_count: session.tab_switch_count || 0,
                result_summary: session.result_summary,
                submitted_at: session.submitted_at,
                stats: {
                    total_questions: totalQ,
                    answered_count: answeredCount,
                    correct_count: correctCount,
                    incorrect_count: incorrectCount,
                    unanswered_count: Math.max(0, totalQ - answeredCount),
                    accuracy_percentage:
                        totalQ > 0 ? Math.round((correctCount / totalQ) * 100) : 0,
                },
                questions: questionsWithAnswers,
            })
        }

        return NextResponse.json({
            success: true,
            data: {
                candidate,
                packages: packagesData,
            },
        })
    } catch (err: any) {
        console.error('Error fetching candidate answers:', err)
        return NextResponse.json(
            { success: false, error: err.message || 'Gagal memuat lembar jawaban' },
            { status: 500 }
        )
    }
}

