// src/lib/spk-helper.ts

export interface SPKWeights {
  cognitive: number;
  disc: number;
  integrity: number;
}

export const DEFAULT_SPK_WEIGHTS: SPKWeights = {
  cognitive: 40,
  disc: 40,
  integrity: 20,
};

export interface PackageWeightItem {
  id: string;
  title: string;
  category: string;
  type: "BENEFIT" | "COST";
  weight: number;
  description?: string;
}

export interface SPKThresholdsConfig {
  recommended: number; // default 80 (Prioritas Wawancara / Disarankan)
  considered: number; // default 65 (Dipertimbangkan)
}

export interface SPKWeightsConfig {
  packages: { [packageId: string]: number };
  thresholds?: SPKThresholdsConfig;
  integrity?: number;
}

export interface CandidatePackageScore {
  packageId: string;
  title: string;
  category: string;
  score: number; // 0 - 100
  weight: number; // 0 - 100
  weightedScore: number;
}

export interface SPKResult {
  candidateId: string;
  fullName: string;
  email: string;
  targetPosition: string;
  packageScores: CandidatePackageScore[];
  discDominant: string; // D, I, S, C
  discIdeal: string; // Karakter ideal untuk posisi ini
  discMatchScore: number; // 60, 80, 100
  tabSwitchCount: number;
  integrityScore: number; // 0 - 100
  integrityWeight: number;
  finalScore: number; // 0 - 100 (2 desimal)
  rank: number;
  recommendation: {
    status: "Prioritas Wawancara" | "Dipertimbangkan" | "Tidak Disarankan";
    badgeClass: string;
  };
}

// 1. Pemetaan Karakter DISC Ideal Berdasarkan Rumpun Pekerjaan
export function getJobRoleIdealDISC(position: string): {
  ideal: string;
  support: string;
} {
  const pos = (position || "").toLowerCase();

  // Posisi Teknis, Analitis & Teliti
  if (
    pos.includes("engineer") ||
    pos.includes("developer") ||
    pos.includes("programmer") ||
    pos.includes("analyst") ||
    pos.includes("data") ||
    pos.includes("qa") ||
    pos.includes("akuntan") ||
    pos.includes("finance") ||
    pos.includes("tech")
  ) {
    return { ideal: "C", support: "S" };
  }

  // Posisi Komersial, Sales & Komunikasi
  if (
    pos.includes("sales") ||
    pos.includes("marketing") ||
    pos.includes("bizdev") ||
    pos.includes("business development") ||
    pos.includes("public relations") ||
    pos.includes("pr") ||
    pos.includes("recruiter") ||
    pos.includes("hr")
  ) {
    return { ideal: "I", support: "D" };
  }

  // Posisi Kepemimpinan & Manajemen
  if (
    pos.includes("lead") ||
    pos.includes("manager") ||
    pos.includes("head") ||
    pos.includes("director") ||
    pos.includes("supervisor") ||
    pos.includes("product manager") ||
    pos.includes("project manager")
  ) {
    return { ideal: "D", support: "I" };
  }

  // Posisi Pelayanan, Admin & Dukungan Operasional
  return { ideal: "S", support: "C" };
}

// 2. Fungsi Utama Kalkulasi SPK dengan Bobot per Paket Soal Database & Ambang Batas Kelulusan Dinamis
export function calculateCandidateSPKWithPackages(
  candidate: any,
  allPackages: any[],
  weightsConfig: SPKWeightsConfig,
): SPKResult {
  const sessions: any[] = candidate.candidate_sessions || [];

  // A. Evaluasi Skor Karakter DISC
  const discSession = sessions.find(
    (s) =>
      s.test_packages?.category === "Kepribadian" ||
      s.result_summary?.type === "disc",
  );
  const discDominant = discSession?.result_summary?.dominant_trait || "-";
  const { ideal, support } = getJobRoleIdealDISC(candidate.target_position);

  let discMatchScore = 60;
  if (discDominant === ideal) {
    discMatchScore = 100;
  } else if (discDominant === support) {
    discMatchScore = 80;
  }

  // B. Hitung Skor per Setiap Paket Tes yang ada di Database
  const packageScores: CandidatePackageScore[] = [];
  let totalWeightedScore = 0;

  allPackages.forEach((pkg) => {
    const matchedSession = sessions.find((s) => s.package_id === pkg.id);
    const weight = weightsConfig.packages[pkg.id] ?? 0;

    let score = 0;
    if (pkg.category === "Kepribadian") {
      score = discMatchScore;
    } else {
      score = matchedSession?.total_score || 0;
    }

    const weightedScore = (weight / 100) * score;
    totalWeightedScore += weightedScore;

    packageScores.push({
      packageId: pkg.id,
      title: pkg.title,
      category: pkg.category,
      score,
      weight,
      weightedScore,
    });
  });

  // C. Log Integritas Anti-Cheat (Sebagai Catatan Audit HR)
  const totalTabSwitches = sessions.reduce(
    (acc, s) => acc + (s.tab_switch_count || 0),
    0,
  );
  const integrityScore = Math.max(0, 100 - totalTabSwitches * 33.3);

  const finalScore = Number(totalWeightedScore.toFixed(2));

  // D. Ambang Batas (Threshold) Dinamis yang Dikonfigurasi Admin (Murni Berdasarkan Skor Akhir)
  const thresholdRec = weightsConfig.thresholds?.recommended ?? 80;
  const thresholdCon = weightsConfig.thresholds?.considered ?? 65;

  let recommendation: SPKResult["recommendation"] = {
    status: "Tidak Disarankan",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  };

  if (finalScore >= thresholdRec) {
    recommendation = {
      status: "Prioritas Wawancara",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  } else if (finalScore >= thresholdCon) {
    recommendation = {
      status: "Dipertimbangkan",
      badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    };
  } else {
    recommendation = {
      status: "Tidak Disarankan",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }

  return {
    candidateId: candidate.id,
    fullName: candidate.full_name,
    email: candidate.email,
    targetPosition: candidate.target_position,
    packageScores,
    discDominant,
    discIdeal: ideal,
    discMatchScore,
    tabSwitchCount: totalTabSwitches,
    integrityScore,
    integrityWeight: 0,
    finalScore,
    rank: 0,
    recommendation,
  };
}

export interface PositionSPKPreset {
  position: string;
  packages: { [packageId: string]: number };
  thresholds: SPKThresholdsConfig;
  updatedAt?: string;
}

export interface AllPositionPresets {
  default: PositionSPKPreset;
  positions: { [positionName: string]: PositionSPKPreset };
}

// Helper: Normalisasi teks untuk mencocokkan variasi penulisan (menghapus tanda baca, spasi berlebih, dan huruf besar/kecil)
export function normalizePositionKey(str: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim()
}

// Helper: Ambil bobot & passing grade
export function getPresetForPosition(
  position: string,
  allPresets?: AllPositionPresets,
  fallbackWeights?: { [packageId: string]: number },
): { config: SPKWeightsConfig; isCustom: boolean; presetName: string } {
  if (!allPresets) {
    return {
      config: {
        packages: fallbackWeights || {},
        thresholds: { recommended: 70, considered: 50 },
      },
      isCustom: false,
      presetName: "Standar Global",
    };
  }

  // 1. Cek exact match (case-insensitive & trim)
  const keys = Object.keys(allPresets.positions || {})
  const target = (position || "").trim().toLowerCase()
  let matchKey = keys.find((p) => p.trim().toLowerCase() === target)

  // 2. Jika belum cocok, cek fuzzy/normalized match (abaikan spasi, strip '-', dll)
  if (!matchKey && target) {
    const normTarget = normalizePositionKey(target)
    matchKey = keys.find((p) => normalizePositionKey(p) === normTarget)
  }

  if (matchKey && allPresets.positions[matchKey]) {
    const custom = allPresets.positions[matchKey];
    return {
      config: {
        packages: custom.packages || fallbackWeights || {},
        thresholds: custom.thresholds || { recommended: 70, considered: 50 },
      },
      isCustom: true,
      presetName: custom.position,
    };
  }
  // Jika tidak ada preset khusus, gunakan Standar Global (Default)
  return {
    config: {
      packages: allPresets.default?.packages || fallbackWeights || {},
      thresholds: allPresets.default?.thresholds || {
        recommended: 70,
        considered: 50,
      },
    },
    isCustom: false,
    presetName: "Standar Global (Default)",
  };
}
