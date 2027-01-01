import type { NightRecord } from '../../core/types';

export function getTodayPersianDate(): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function createEmptyNightRecord(index = 1): NightRecord {
  return {
    id: `night-${Date.now()}`,
    title: `ایونت شب ${index}`,
    dateText: getTodayPersianDate(),
    teamAName: 'تیم الف',
    teamBName: 'تیم ب',
    gameScores: {},
    doarPairs: [
      { id: 'dp-1', team: 'a', pairName: 'زوج ۱ (تیم الف)', words: 0, roundWinBonus: false },
      { id: 'dp-2', team: 'a', pairName: 'زوج ۲ (تیم الف)', words: 0, roundWinBonus: false },
      { id: 'dp-3', team: 'a', pairName: 'زوج ۳ (تیم الف)', words: 0, roundWinBonus: false },
      { id: 'dp-4', team: 'b', pairName: 'زوج ۴ (تیم ب)', words: 0, roundWinBonus: false },
      { id: 'dp-5', team: 'b', pairName: 'زوج ۵ (تیم ب)', words: 0, roundWinBonus: false },
      { id: 'dp-6', team: 'b', pairName: 'زوج ۶ (تیم ب)', words: 0, roundWinBonus: false },
    ],
    yellowCards: { a: 0, b: 0 },
    redCards: { a: 0, b: 0 },
    quizSeats: Array.from({ length: 12 }, (_, idx) => ({
      name: `نفر ${idx + 1}`,
      team: idx % 2 === 0 ? 'a' : 'b',
      ticks: 0,
      burns: 0,
    })),
    notes: '',
    updatedAt: Date.now(),
  };
}

export const MAIN_GAME_ROWS = [
  { id: 'g1', title: '۱. رنگ اشتباه (۴ دور × ۱۰)', max: 40, step: 10 },
  { id: 'g2', title: '۲. لیوان را برگردان! (۲ راند × ۲۰)', max: 40, step: 20 },
  { id: 'g3', title: '۳. سوالات سه‌جوابی (تیک بیشتر)', max: 40, step: 20 },
  { id: 'g5', title: '۵. بلندترین برج لیوانی (ویژه)', max: 50, step: 50 },
  { id: 'g6', title: '۶. کی جعبه رو زودتر برمی‌داره', max: 40, step: 10 },
];

export function computeNightTotals(night: NightRecord) {
  const mainA = MAIN_GAME_ROWS.reduce((sum, r) => sum + (night.gameScores[r.id]?.a ?? 0), 0);
  const mainB = MAIN_GAME_ROWS.reduce((sum, r) => sum + (night.gameScores[r.id]?.b ?? 0), 0);

  const doarA = night.doarPairs
    .filter((p) => p.team === 'a')
    .reduce((sum, p) => sum + p.words * 10 + (p.roundWinBonus ? 10 : 0), 0);
  const doarB = night.doarPairs
    .filter((p) => p.team === 'b')
    .reduce((sum, p) => sum + p.words * 10 + (p.roundWinBonus ? 10 : 0), 0);

  const penaltyA = (night.yellowCards?.a ?? 0) * 2;
  const penaltyB = (night.yellowCards?.b ?? 0) * 2;

  const netA = mainA + doarA - penaltyA;
  const netB = mainB + doarB - penaltyB;

  const quizTicksA = night.quizSeats
    .filter((s, idx) => (s.team ? s.team === 'a' : idx % 2 === 0))
    .reduce((sum, s) => sum + s.ticks, 0);
  const quizTicksB = night.quizSeats
    .filter((s, idx) => (s.team ? s.team === 'b' : idx % 2 === 1))
    .reduce((sum, s) => sum + s.ticks, 0);

  return {
    mainA,
    mainB,
    doarA,
    doarB,
    penaltyA,
    penaltyB,
    netA,
    netB,
    quizTicksA,
    quizTicksB,
  };
}
