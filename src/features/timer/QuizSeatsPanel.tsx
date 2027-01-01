import React, { useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, UserPlus, Users, X } from 'lucide-react';
import type { QuizSeatEntry } from '../../core/types';
import { loadStorage } from '../../core/storage';
import { toPersianDigits } from '../../core/persian';

interface TeamMakerStorage {
  mainTeams?: Array<{ id: string; name: string }>;
  players?: Array<{ id: string; name: string; mainTeamId: string }>;
}

interface QuizSeatsPanelProps {
  seats: QuizSeatEntry[];
  teamAName: string;
  teamBName: string;
  onChangeSeats: (next: QuizSeatEntry[]) => void;
  onClose: () => void;
}

export const QuizSeatsPanel: React.FC<QuizSeatsPanelProps> = ({
  seats,
  teamAName,
  teamBName,
  onChangeSeats,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [newTeam, setNewTeam] = useState<'a' | 'b'>('a');
  const [statusNote, setStatusNote] = useState('');

  const importFromTeamMaker = () => {
    const stored = loadStorage<TeamMakerStorage>('mm_team_maker_v1', {});
    const players = stored.players ?? [];
    const mainTeams = stored.mainTeams ?? [];

    if (players.length === 0) {
      setStatusNote('در بخش «تیم‌ساز» هنوز نفراتی وارد نشده‌اند.');
      return;
    }

    const firstTeamId = mainTeams[0]?.id ?? 'red';
    const teamAPlayers = players.filter((p) => p.mainTeamId === firstTeamId);
    const teamBPlayers = players.filter((p) => p.mainTeamId !== firstTeamId);

    const interleaved: QuizSeatEntry[] = [];
    const maxLen = Math.max(teamAPlayers.length, teamBPlayers.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < teamAPlayers.length) {
        interleaved.push({
          name: teamAPlayers[i].name,
          team: 'a',
          ticks: 0,
          burns: 0,
        });
      }
      if (i < teamBPlayers.length) {
        interleaved.push({
          name: teamBPlayers[i].name,
          team: 'b',
          ticks: 0,
          burns: 0,
        });
      }
    }

    onChangeSeats(interleaved);
    setStatusNote(`${toPersianDigits(interleaved.length)} نفر به صورت یکی‌درمیان از تیم‌ساز چیده شدند.`);
  };

  const addManualSeat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onChangeSeats([
      ...seats,
      { name: trimmed, team: newTeam, ticks: 0, burns: 0 },
    ]);
    setNewName('');
    setNewTeam((prev) => (prev === 'a' ? 'b' : 'a'));
  };

  const moveSeat = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= seats.length) return;
    const copy = [...seats];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChangeSeats(copy);
  };

  const toggleTeam = (idx: number) => {
    onChangeSeats(
      seats.map((s, i) => (i === idx ? { ...s, team: s.team === 'a' ? 'b' : 'a' } : s))
    );
  };

  const renameSeat = (idx: number, name: string) => {
    onChangeSeats(seats.map((s, i) => (i === idx ? { ...s, name } : s)));
  };

  const removeSeat = (idx: number) => {
    if (seats.length <= 1) return;
    onChangeSeats(seats.filter((_, i) => i !== idx));
  };

  return (
    <section className="mm-card mm-card-amber stack-sm">
      <div className="row-between">
        <div style={{ fontWeight: 900, fontSize: 15 }}>ترتیب نشستن بازیکنان (صندلی ۱ تا {toPersianDigits(seats.length)})</div>
        <button type="button" className="mm-chip" onClick={onClose} aria-label="بستن">
          <X size={15} />
        </button>
      </div>

      <button
        type="button"
        className="mm-btn mm-btn-cyan"
        style={{ padding: '9px 12px', fontSize: 13 }}
        onClick={importFromTeamMaker}
      >
        <Users size={16} />
        <span>آوردن نفرات از تیم‌ساز (چینش یکی‌درمیان)</span>
      </button>

      {statusNote && (
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>{statusNote}</div>
      )}

      {/* Add single person */}
      <form onSubmit={addManualSeat} style={{ display: 'flex', gap: 6 }}>
        <input
          type="text"
          className="mm-input"
          style={{ padding: '7px 10px', fontSize: 13 }}
          placeholder="نام بازیکن جدید..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button
          type="button"
          className="mm-chip"
          onClick={() => setNewTeam((t) => (t === 'a' ? 'b' : 'a'))}
          style={{
            background: newTeam === 'a' ? 'var(--cyan)' : 'var(--pink)',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          {newTeam === 'a' ? teamAName : teamBName}
        </button>
        <button
          type="submit"
          className="mm-btn mm-btn-mint"
          style={{ padding: '0 10px', flexShrink: 0 }}
          aria-label="افزودن"
        >
          <UserPlus size={16} />
        </button>
      </form>

      {/* Seat Order List */}
      <div className="stack-sm" style={{ maxHeight: 280, overflowY: 'auto', paddingLeft: 2 }}>
        {seats.map((seat, idx) => {
          const isA = seat.team === 'a';
          return (
            <div
              key={idx}
              style={{
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto auto auto auto',
                alignItems: 'center',
                gap: 5,
                background: '#fff',
                border: `1.5px solid ${isA ? 'var(--cyan)' : 'var(--pink)'}`,
                borderRadius: 12,
                padding: '5px 7px',
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 900, minWidth: 20 }}>
                {toPersianDigits(idx + 1)}.
              </span>

              <input
                type="text"
                className="mm-input"
                style={{ padding: '4px 7px', fontSize: 12 }}
                value={seat.name}
                onChange={(e) => renameSeat(idx, e.target.value)}
              />

              <button
                type="button"
                onClick={() => toggleTeam(idx)}
                style={{
                  background: isA ? 'var(--cyan)' : 'var(--pink)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '3px 7px',
                  fontSize: 11,
                  fontWeight: 800,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                {isA ? 'الف' : 'ب'}
              </button>

              <button
                type="button"
                className="mm-chip"
                style={{ padding: 3 }}
                disabled={idx === 0}
                onClick={() => moveSeat(idx, -1)}
                aria-label="بالا"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className="mm-chip"
                style={{ padding: 3 }}
                disabled={idx === seats.length - 1}
                onClick={() => moveSeat(idx, 1)}
                aria-label="پایین"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                className="mm-chip"
                style={{ padding: 3 }}
                disabled={seats.length <= 1}
                onClick={() => removeSeat(idx)}
                aria-label="حذف"
              >
                <Trash2 size={13} color="#D9381E" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
