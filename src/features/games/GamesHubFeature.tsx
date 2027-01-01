import React, { useState } from 'react';
import { Timer, ChevronDown, ChevronUp, Trophy, AlertTriangle, Clock, Award } from 'lucide-react';
import type { AppContextValue } from '../../core/types';
import { GAMES_DATA } from './gamesData';
import { TIMER_PRESETS } from '../timer/timerPresets';

export const GamesHubFeature: React.FC<{ ctx: AppContextValue }> = ({ ctx }) => {
  const { selectPreset, setActiveTab } = ctx;
  const [expandedId, setExpandedId] = useState<string>('game-3');

  const launchGameTimer = (presetId?: string) => {
    const found = TIMER_PRESETS.find((p) => p.id === presetId);
    if (found) {
      selectPreset(found, true);
    }
    setActiveTab('timer');
  };

  return (
    <div className="stack-md">
      {/* Top Overview Banner matching new PDF */}
      <section
        className="mm-card stack-sm"
        style={{ background: 'var(--dark)', color: '#fff', textAlign: 'center', padding: '14px' }}
      >
        <div style={{ fontWeight: 900, fontSize: 16 }}>روند و قوانین جدید مسابقه محله</div>
        <div style={{ fontSize: 12, color: '#e2e8f0' }}>
          مقیاس امتیازها ۱۰ برابری: ۵ بازی اول (۲۱۰ امتیاز) + بازی دُور ← فقط یک تیم برنده نهایی
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 8,
            marginTop: 4,
          }}
        >
          <span
            className="mm-chip"
            style={{ background: '#FEF3C7', color: '#92400E', borderColor: '#F59E0B', fontSize: 11 }}
          >
            <AlertTriangle size={12} />
            کارت زرد = ۲- امتیاز
          </span>
          <span
            className="mm-chip"
            style={{ background: '#FEE2E2', color: '#991B1B', borderColor: '#EF4444', fontSize: 11 }}
          >
            کارت قرمز = محرومیت در همان دور
          </span>
        </div>
      </section>

      {/* Games List */}
      {GAMES_DATA.map((game) => {
        const isOpen = expandedId === game.id;
        return (
          <section key={game.id} className={`mm-card mm-card-${game.accent} stack-sm`}>
            <div
              className="row-between"
              onClick={() => setExpandedId(isOpen ? '' : game.id)}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  className="font-display"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: `var(--${game.accent})`,
                    color: '#fff',
                    border: '2px solid var(--ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 21,
                    flexShrink: 0,
                  }}
                >
                  {game.numberLabel}
                </div>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 15 }}>{game.title}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 11,
                        fontWeight: 700,
                        background: '#fff',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: 999,
                        padding: '1px 8px',
                      }}
                    >
                      <Clock size={11} />
                      {game.durationLabel}
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 11,
                        fontWeight: 800,
                        background: '#fff',
                        border: `1.5px solid var(--${game.accent})`,
                        color: 'var(--ink)',
                        borderRadius: 999,
                        padding: '1px 8px',
                      }}
                    >
                      <Award size={11} />
                      {game.pointsLabel}
                    </span>
                  </div>
                </div>
              </div>

              {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>

            {isOpen && (
              <div
                className="stack-sm"
                style={{ paddingTop: 8, borderTop: '1.5px dashed rgba(26,34,44,0.18)' }}
              >
                <ul style={{ margin: 0, paddingRight: 18, fontSize: 13, lineHeight: 1.8 }}>
                  {game.rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  {game.presetId && (
                    <button
                      type="button"
                      className={`mm-btn mm-btn-${game.accent}`}
                      style={{ flex: 1, padding: '9px 10px', fontSize: 13 }}
                      onClick={() => launchGameTimer(game.presetId)}
                    >
                      <Timer size={16} />
                      <span>باز کردن تایمر</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="mm-btn mm-btn-white"
                    style={{ flex: 1, padding: '9px 10px', fontSize: 13 }}
                    onClick={() => setActiveTab('scoreboard')}
                  >
                    <Trophy size={16} />
                    <span>ثبت امتیاز</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
