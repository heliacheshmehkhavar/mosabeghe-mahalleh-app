import React, { useState } from 'react';
import { Timer, ChevronDown, ChevronUp } from 'lucide-react';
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
      <div
        className="mm-card"
        style={{ background: 'var(--dark)', color: '#fff', textAlign: 'center', padding: '12px 14px' }}
      >
        <div style={{ fontWeight: 900, fontSize: 15 }}>روند کلی ایونت و کارت قوانین بازی‌ها</div>
        <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
          سقف امتیاز رقابت اصلی: ۲۱ امتیاز + برنده مستقل دُور
        </div>
      </div>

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
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: `var(--${game.accent})`,
                    color: '#fff',
                    border: '2px solid var(--ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    flexShrink: 0,
                  }}
                >
                  {game.numberLabel}
                </div>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 15 }}>{game.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {game.durationLabel} • {game.pointsLabel}
                  </div>
                </div>
              </div>

              {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>

            {isOpen && (
              <div className="stack-sm" style={{ paddingTop: 6, borderTop: '1.5px dashed rgba(26,34,44,0.18)' }}>
                <ul style={{ margin: 0, paddingRight: 18, fontSize: 13, lineHeight: 1.75 }}>
                  {game.rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>

                {game.presetId && (
                  <button
                    type="button"
                    className={`mm-btn mm-btn-${game.accent}`}
                    style={{ padding: '9px 12px', fontSize: 13, marginTop: 4 }}
                    onClick={() => launchGameTimer(game.presetId)}
                  >
                    <Timer size={16} />
                    <span>باز کردن تایمر این بازی</span>
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
