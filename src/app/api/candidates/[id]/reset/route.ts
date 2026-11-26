import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: candidateId } = await params;

    if (!candidateId) {
      return NextResponse.json(
        { success: false, error: "ID kandidat tidak valid" },
        { status: 400 },
      );
    }

    // ambil seluruh session_id milik kandidat ini
    const { data: sessions, error: sessionErr } = await supabase
      .from("candidate_sessions")
      .select("id")
      .eq("candidate_id", candidateId);

    if (sessionErr) throw sessionErr;
    const sessionIds = (sessions || []).map((s) => s.id);

    // hapus seluruh jawaban yang pernah dikerjakan kandidat
    if (sessionIds.length > 0) {
      const { error: delAnsErr } = await supabase
        .from("candidate_answers")
        .delete()
        .in("session_id", sessionIds);

      if (delAnsErr) throw delAnsErr;
    }

    // reset sesi ke status 'invited' dan reset semua nilai
    const newExpiry = new Date();
    newExpiry.setDate(newExpiry.getDate() + 3);

    const { error: updateSessionErr } = await supabase
      .from("candidate_sessions")
      .update({
        status: "invited",
        tab_switch_count: 0,
        started_at: null,
        submitted_at: null,
        total_score: null,
        result_summary: null,
        expires_at: newExpiry.toISOString(),
      })
      .eq("candidate_id", candidateId);

    if (updateSessionErr) throw updateSessionErr;

    return NextResponse.json({
      success: true,
      message: "Ujian berhasil direset",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Gagal mereset ujian" },
      { status: 500 },
    );
  }
}
