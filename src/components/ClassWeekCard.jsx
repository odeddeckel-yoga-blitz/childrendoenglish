import { useState } from 'react';
import Pic from './Pic';
import { t } from '../utils/i18n';
import { getClassUnit } from '../utils/classUnit';
import { sendLearn } from '../utils/learnBeacon';

// "This week in class" (RC12): the unit a parent pinned on its unit
// page, one tap from home (menu and landing). Nothing pinned → nothing shown.
export default function ClassWeekCard({ lang, className = '' }) {
  const [unit] = useState(getClassUnit);
  if (!unit) return null;
  return (
    <a
      href={unit.path}
      onClick={() => sendLearn('wk', 'open')}
      data-testid="class-week-card"
      className={`t ${className}`}
    >
      <Pic of="book" />
      <span><b>{t('classWeek', lang)}: <bdi dir="ltr">{unit.name}</bdi></b><small>{t('classWeekDesc', lang)}</small></span>
    </a>
  );
}
