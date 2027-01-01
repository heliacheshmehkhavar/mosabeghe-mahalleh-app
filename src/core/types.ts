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
  /** Optional random range for Doar hidden bomb game */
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

export interface TeamScoreState {
  teamAName: string;
  teamBName: string;
  gameScores: Record<string, { a: number; b: number }>;
  quizTicksA: number[];
  quizTicksB: number[];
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
