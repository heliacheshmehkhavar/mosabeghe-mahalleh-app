import type { AppFeatureModule } from './types';
import { TimerFeature } from '../features/timer/TimerFeature';
import { QuestionsFeature } from '../features/questions/QuestionsFeature';
import { GamesHubFeature } from '../features/games/GamesHubFeature';
import { ScoreboardFeature } from '../features/scoreboard/ScoreboardFeature';
import { TeamMakerFeature } from '../features/team-maker/TeamMakerFeature';

/**
 * رجیستری ماژول‌های برنامه:
 * برای اضافه کردن فیچر جدید (مثلاً برگه خطای VAR یا قرعه‌کشی تیم‌ها)،
 * کافی است یک پوشه در src/features بسازید و آن را به این آرایه اضافه کنید.
 */
const RAW_FEATURES: AppFeatureModule[] = [
  {
    id: 'timer',
    title: 'تایمر مسابقه محله',
    shortTitle: 'تایمر',
    accent: 'pink',
    order: 1,
    iconName: 'timer',
    Component: TimerFeature,
  },
  {
    id: 'questions',
    title: 'بایگانی سوالات سه‌جوابی',
    shortTitle: 'سوالات',
    accent: 'purple',
    order: 2,
    iconName: 'archive',
    Component: QuestionsFeature,
  },
  {
    id: 'team-maker',
    title: 'تیم‌ساز مسابقه',
    shortTitle: 'تیم‌ساز',
    accent: 'mint',
    order: 3,
    iconName: 'teams',
    Component: TeamMakerFeature,
  },
  {
    id: 'games',
    title: 'قوانین و روند بازی‌ها',
    shortTitle: 'بازی‌ها',
    accent: 'amber',
    order: 4,
    iconName: 'games',
    Component: GamesHubFeature,
  },
  {
    id: 'scoreboard',
    title: 'تیک‌شماری و امتیاز',
    shortTitle: 'امتیاز',
    accent: 'cyan',
    order: 5,
    iconName: 'scoreboard',
    Component: ScoreboardFeature,
  },
];

export const APP_FEATURES: AppFeatureModule[] = [...RAW_FEATURES].sort(
  (a, b) => a.order - b.order
);
