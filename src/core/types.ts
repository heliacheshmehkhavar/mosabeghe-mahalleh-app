import type { ComponentType } from 'react';

export type AccentColor =
  | 'pink'
  | 'cyan'
  | 'amber'
  | 'purple'
  | 'red'
  | 'mint'
  | 'dark';

export interface QuestionItem {
  id: string;
  prompt: string;
  answers: [string, string, string];
  /** Optional index (0, 1, or 2) if used as 3-option MCQ; null means all 3 items are answers */
  correctIndex: number | null;
  category: string;
  asked: boolean;
  createdAt: number;
}

export interface TimerPreset {
  id: string;
  title: string;
  subtitle: string;
  durationSec: number;
  ringDurationSec: number;
  urgentThresholdSec: number;
  tickAlways: boolean;
  accent: AccentColor;
  randomRangeSec?: [number, number];
  hideRemaining?: boolean;
}

export interface GameInfo {
  id: string;
  numberLabel: string;
  title: string;
  durationLabel: string;
  pointsLabel: string;
  accent: AccentColor;
  presetId?: string;
  rules: string[];
}

export interface DoarPairEntry {
  id: string;
  team: 'a' | 'b';
  pairName: string;
  words: number;
  roundWinBonus: boolean;
}

export interface QuizSeatEntry {
  name: string;
  team: 'a' | 'b';
  ticks: number;
  burns: number;
}

export interface NightRecord {
  id: string;
  title: string;
  dateText: string;
  teamAName: string;
  teamBName: string;
  /** Scores for games 1, 2, 3, 5, 6 (10x scale: 40/40/40/50/40) */
  gameScores: Record<string, { a: number; b: number }>;
  /** 6 pairs for Game 7 Doar (3 from Team A, 3 from Team B) */
  doarPairs: DoarPairEntry[];
  /** Yellow cards count (each -2 points) */
  yellowCards: { a: number; b: number };
  /** Red cards count (player suspended for that round) */
  redCards: { a: number; b: number };
  /** Game 3 alternating 12 seats (odd indices = Team A, even = Team B) */
  quizSeats: QuizSeatEntry[];
  notes?: string;
  updatedAt: number;
}

export interface TeamScoreState {
  currentNight: NightRecord;
  archivedNights: NightRecord[];
}

export interface AppContextValue {
  activeTab: string;
  setActiveTab: (tabId: string) => void;
  activePreset: TimerPreset;
  selectPreset: (preset: TimerPreset, autoRandomize?: boolean) => void;
  activeQuestion: QuestionItem | null;
  setActiveQuestion: (q: QuestionItem | null) => void;
  questions: QuestionItem[];
  setQuestions: React.Dispatch<React.SetStateAction<QuestionItem[]>>;
  scoreState: TeamScoreState;
  setScoreState: React.Dispatch<React.SetStateAction<TeamScoreState>>;
  openQuestionInTimer: (q: QuestionItem) => void;
  markQuestionAsked: (id: string, asked: boolean) => void;
}

export interface AppFeatureModule {
  id: string;
  title: string;
  shortTitle: string;
  accent: AccentColor;
  order: number;
  iconName: 'timer' | 'archive' | 'games' | 'scoreboard' | 'teams';
  Component: ComponentType<{ ctx: AppContextValue }>;
}
