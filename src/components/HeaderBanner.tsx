import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { CrownMotif, DiceMotif, SquiggleMotif } from './MotifArt';

interface HeaderBannerProps {
  muted: boolean;
  onToggleMute: () => void;
  subtitle?: string;
}

export const HeaderBanner: React.FC<HeaderBannerProps> = ({
  muted,
  onToggleMute,
  subtitle = 'دو تیم شش‌نفره • شش تیم دونفره • دوازده شرکت‌کننده',
}) => {
  return (
    <header style={{ marginBottom: 14, textAlign: 'center', position: 'relative' }}>
      <div className="mm-header-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <CrownMotif size={26} />
            <DiceMotif size={24} />
          </div>

          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: 30,
              lineHeight: 1.05,
              textShadow: '0 2px 0 rgba(26,34,44,0.35)',
            }}
          >
            مسابقه محله
          </h1>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'فعال کردن صدا' : 'بی‌صدا کردن'}
            style={{
              background: muted ? '#1A222C' : '#FFF5D6',
              color: muted ? '#FFFFFF' : '#1A222C',
              border: '2px solid #1A222C',
              borderRadius: 12,
              width: 38,
              height: 36,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 0 #1A222C',
            }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </div>

      <div className="mm-subtitle-pill">
        <SquiggleMotif />
        <span>{subtitle}</span>
        <SquiggleMotif flip />
      </div>
    </header>
  );
};
