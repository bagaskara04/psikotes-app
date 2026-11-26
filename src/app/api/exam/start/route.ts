import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// pengacakan soal
function seededRandom(seed: number) {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 42944967296;
}

function stringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return hash;
}

function shuffleArray<T>(array: T[], seedStr: string): T[] {
  const arr = [...array];
  let seed = stringToSeed(seedStr);
  for (let i = arr.length - 1; i > 0; i--) {
    const rand = seededRandom(seed++);
    const j = Math.floor(rand * (i + 1));
    [arr[i], (arr[j] = arr[j]), arr[i]];
  }
  return arr;
}

export async function POST(request: Request) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token tidak valid" },
        { status: 400 },
      );
    }

    // cari kandidat dan sesi ujian
    const { data: candidate, error: candError } = await supabase
      .from("candidates")
      .select(
        `
                id, full_name, email, target_position, access_token,
                candidate_sessions(
                    id, package_id, status, started_at, 
                    test_packages(
                        id, title, category, description, duration_minutes, question_count
                        )
                        )
                `,
      )
      .eq("access_token", token)
      .single();

    if (candError || !candidate) {
      return NextResponse.json(
        { success: false, error: "Kandidat tidak ditemukan" },
        { status: 404 },
      );
    }

    const sessions = candidate.candidate_sessions || [];
    const packageIds = sessions.map((s: any) => s.package_id);

    // Ambil seluruh butir pertanyaan dan opsi (tanpa kunci jawaban)
    const { data: questions, error: qError } = await supabase
      .from("questions")
      .select(
        `
                id, package_id, question_order, question_text, question_type, image_url,
                question_options(
                id, option_label, option_text, disc_category)`,
      )
      .in("package_id", packageIds)
      .order("question_order", { ascending: true });

    if (qError) throw qError;

    // update status sesi menjadi in_progress jika baru mulai
    const now = new Date();
    const nowIso = now.toISOString();
    let earliestStartedAt: number | null = null;

    for (const sess of sessions) {
      if (sess.status === "invited") {
        await supabase
          .from("candidate_sessions")
          .update({ status: "in_progress", started_at: nowIso })
          .eq("id", sess.id);
        sess.started_at = nowIso;
        sess.status = "in_progress";
        if (!earliestStartedAt) earliestStartedAt = now.getTime();
      } else if (sess.started_at) {
        const sTime = new Date(sess.started_at).getTime();
        if (!earliestStartedAt || sTime < earliestStartedAt) {
          earliestStartedAt = sTime;
        }
      }
    }

    const examStartTime = earliestStartedAt || now.getTime();
    const totalMinutes = sessions.reduce(
      (acc: number, s: any) => acc + (s.test_packages?.duration_minutes || 30),
      0,
    );
    const totalSeconds = totalMinutes * 60;
    const elapsedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - examStartTime) / 1000),
    );
    const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);

    // pengacakan soal
    const allQuestions = questions || [];
    const cognitiveQuestions = allQuestions.filter(
      (q) => q.question_type !== "disc",
    );
    const discQuestions = allQuestions.filter(
      (q) => q.question_type === "disc",
    );

    const shuffledCognitive = shuffleArray(
      cognitiveQuestions,
      `${candidate.id}_${token}`,
    );

    const finalQuestions = [...shuffledCognitive, ...discQuestions];

    return NextResponse.json({
      success: true,
      data: {
        candidate: {
          full_name: candidate.full_name,
          target_position: candidate.target_position,
        },
        sessions,
        questions: finalQuestions,
        total_duration_seconds: totalSeconds,
        remaining_seconds: remainingSeconds,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 },
    );
  }
}
