import React from 'react';
import { Timer, BookOpenCheck, Trophy, Gamepad2, Users } from 'lucide-react';
import type { AppFeatureModule } from '../core/types';

interface BottomNavProps {
  features: AppFeatureModule[];
  activeTab: string;
  onSelect: (id: string) => void;
}

const ICONS: Record<AppFeatureModule['iconName'], React.ReactNode> = {
  timer: <Timer size={20} />,
  archive: <BookOpenCheck size={20} />,
  games: <Gamepad2 size={20} />,
  scoreboard: <Trophy size={20} />,
  teams: <Users size={20} />,
};

export const BottomNav: React.FC<BottomNavProps> = ({ features, activeTab, onSelect }) => {
  return (
    <nav className="mm-bottom-nav" aria-label="منوی اصلی برنامه">
      {features.map((feat) => {
        const isActive = feat.id === activeTab;
        return (
          <button
            key={feat.id}
            type="button"
            className={`mm-nav-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(feat.id)}
          >
            {ICONS[feat.iconName]}
            <span>{feat.shortTitle}</span>
          </button>
        );
      })}
    </nav>
  );
};
