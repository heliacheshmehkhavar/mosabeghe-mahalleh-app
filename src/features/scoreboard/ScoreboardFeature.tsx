import React from 'react';
import { Plus, Minus, RotateCcw } from 'lucide-react';
import type { AppContextValue } from '../../core/types';
import { toPersianDigits } from '../../core/persian';

const SCORE_ROWS = [
  { id: 'g1', title: '۱. رنگ اشتباه', max: 4 },
  { id: 'g2', title: '۲. لیوان را برگردان!', max: 4 },
  { id: 'g3', title: '۳. سوالات سه‌جوابی', max: 4 },
  { id: 'g5', title: '۵. بلندترین برج لیوانی', max: 5 },
  { id: 'g6', title: '۶. کی جعبه رو زودتر برمی‌داره', max: 4 },
];

export const ScoreboardFeature: React.FC<{ ctx: AppContextValue }> = ({ ctx }) => {
  const { scoreState, setScoreState } = ctx;

  const totalA = SCORE_ROWS.reduce((acc, r) => acc + (scoreState.gameScores[r.id]?.a ?? 0), 0);
  const totalB = SCORE_ROWS.reduce((acc, r) => acc + (scoreState.gameScores[r.id]?.b ?? 0), 0);

  const totalQuizTicksA = scoreState.quizTicksA.reduce((a, b) => a + b, 0);
  const totalQuizTicksB = scoreState.quizTicksB.reduce((a, b) => a + b, 0);

  const updateGameScore = (gameId: string, team: 'a' | 'b', delta: number, max: number) => {
    setScoreState((prev) => {
      const current = prev.gameScores[gameId] ?? { a: 0, b: 0 };
      const nextVal = Math.max(0, Math.min(max, current[team] + delta));
      return {
        ...prev,
        gameScores: {
          ...prev.gameScores,
          [gameId]: { ...current, [team]: nextVal },
        },
      };
    });
  };

  const updateQuizTick = (team: 'A' | 'B', index: number, delta: number) => {
    setScoreState((prev) => {
      const key = team === 'A' ? 'quizTicksA' : 'quizTicksB';
      const arr = [...prev[key]];
      arr[index] = Math.max(0, (arr[index] ?? 0) + delta);
      return { ...prev, [key]: arr };
    });
  };

  const resetAllScores = () => {
    setScoreState({
      teamAName: 'تیم الف',
      teamBName: 'تیم ب',
      gameScores: {},
      quizTicksA: [0, 0, 0, 0, 0, 0],
      quizTicksB: [0, 0, 0, 0, 0, 0],
    });
  };

  return (
    <div className="stack-md">
      {/* Main Score Sheet */}
      <section className="mm-card mm-card-cyan stack-sm">
        <div className="row-between">
          <div style={{ fontWeight: 900, fontSize: 16 }}>برگه امتیازدهی داوران (سقف ۲۱)</div>
          <button type="button" className="mm-chip" onClick={resetAllScores}>
            <RotateCcw size={13} />
            <span>ریست امتیازها</span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <input
            type="text"
            className="mm-input"
            value={scoreState.teamAName}
            onChange={(e) => setScoreState((p) => ({ ...p, teamAName: e.target.value }))}
            aria-label="نام تیم اول"
          />
          <input
            type="text"
            className="mm-input"
            value={scoreState.teamBName}
            onChange={(e) => setScoreState((p) => ({ ...p, teamBName: e.target.value }))}
            aria-label="نام تیم دوم"
          />
        </div>

        <div className="stack-sm">
          {SCORE_ROWS.map((row) => {
            const val = scoreState.gameScores[row.id] ?? { a: 0, b: 0 };
            return (
              <div
                key={row.id}
                style={{
                  background: '#fff',
                  border: '2px solid #e2e8f0',
                  borderRadius: 14,
                  padding: '8px 10px',
                }}
              >
                <div className="row-between" style={{ marginBottom: 6 }}>
                  <span style={{ fontWeight: 800, fontSize: 13 }}>{row.title}</span>
                  <span className="mm-chip" style={{ fontSize: 11, padding: '1px 8px' }}>
                    سقف {toPersianDigits(row.max)}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div className="row-between" style={{ background: 'var(--cyan-soft)', borderRadius: 10, padding: '4px 8px' }}>
                    <button
                      type="button"
                      className="mm-chip"
                      style={{ padding: 4 }}
                      onClick={() => updateGameScore(row.id, 'a', -1, row.max)}
                    >
                      <Minus size={14} />
                    </button>
                    <strong style={{ fontSize: 15 }}>{toPersianDigits(val.a)}</strong>
                    <button
                      type="button"
                      className="mm-chip"
                      style={{ padding: 4 }}
                      onClick={() => updateGameScore(row.id, 'a', 1, row.max)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="row-between" style={{ background: 'var(--pink-soft)', borderRadius: 10, padding: '4px 8px' }}>
                    <button
                      type="button"
                      className="mm-chip"
                      style={{ padding: 4 }}
                      onClick={() => updateGameScore(row.id, 'b', -1, row.max)}
                    >
                      <Minus size={14} />
                    </button>
                    <strong style={{ fontSize: 15 }}>{toPersianDigits(val.b)}</strong>
                    <button
                      type="button"
                      className="mm-chip"
                      style={{ padding: 4 }}
                      onClick={() => updateGameScore(row.id, 'b', 1, row.max)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Totals Bar */}
        <div
          style={{
            background: 'var(--dark)',
            color: '#fff',
            borderRadius: 14,
            padding: '10px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontWeight: 900,
          }}
        >
          <span>{scoreState.teamAName}: {toPersianDigits(totalA)}</span>
          <span style={{ color: 'var(--amber)' }}>جمع کل (از ۲۱)</span>
          <span>{scoreState.teamBName}: {toPersianDigits(totalB)}</span>
        </div>
      </section>

      {/* Game 3 Tick Counter */}
      <section className="mm-card mm-card-purple stack-sm">
        <div className="row-between">
          <div style={{ fontWeight: 900, fontSize: 15 }}>تیک‌شماری بازی سوم (سوالات سه‌جوابی)</div>
          <span className="mm-chip" style={{ fontSize: 11 }}>
            {toPersianDigits(totalQuizTicksA)} به {toPersianDigits(totalQuizTicksB)}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {(['A', 'B'] as const).map((team) => {
            const ticks = team === 'A' ? scoreState.quizTicksA : scoreState.quizTicksB;
            const teamLabel = team === 'A' ? scoreState.teamAName : scoreState.teamBName;
            return (
              <div key={team} className="stack-sm">
                <div style={{ fontWeight: 800, fontSize: 13, textAlign: 'center' }}>{teamLabel}</div>
                {ticks.map((val, idx) => (
                  <div
                    key={idx}
                    className="row-between"
                    style={{
                      background: '#fff',
                      border: '1.5px solid #d8b4fe',
                      borderRadius: 10,
                      padding: '4px 8px',
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 700 }}>نفر {toPersianDigits(idx + 1)}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: '2px 5px' }}
                        onClick={() => updateQuizTick(team, idx, -1)}
                      >
                        -
                      </button>
                      <strong style={{ minWidth: 16, textAlign: 'center' }}>{toPersianDigits(val)}</strong>
                      <button
                        type="button"
                        className="mm-chip"
                        style={{ padding: '2px 5px' }}
                        onClick={() => updateQuizTick(team, idx, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
