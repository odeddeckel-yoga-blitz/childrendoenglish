import { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { t } from '../utils/i18n';
import { sendLearn } from '../utils/learnBeacon';
import { AVATARS, avatarName } from '../utils/avatars';
import Avatar from './Avatar';
import AppHeader from './AppHeader';
import Ltr from './Ltr';

export default function PlayerCreate({ lang = 'en', onCreatePlayer, onBack, first = false }) {
  // First-visit funnel (cookieless onb tally): screen shown → player created
  // → first quiz started/finished. Only the FIRST player counts — adding a
  // sibling is not onboarding.
  useEffect(() => { if (first) sendLearn('onb', 'create_view'); }, [first]);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0].was);
  const [canRead, setCanRead] = useState(true);

  // Play-first: the FIRST player may skip the name (a typed name was the
  // first wall) — they get a default name and a rename offer after their
  // first quiz. Adding a sibling still needs a name to tell profiles apart.
  const nameOptional = first;
  const canCreate = nameOptional || !!name.trim();

  const handleCreate = () => {
    if (!canCreate) return;
    if (name.trim()) onCreatePlayer(name.trim(), avatar, canRead);
    else onCreatePlayer(t('defaultPlayerName', lang), avatar, canRead, true);
  };

  return (
    <div>
      <AppHeader lang={lang} />
      <div className="form">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {onBack && (
            <button onClick={onBack} className="sq" aria-label={t('backToMenu', lang)}><ArrowLeft className="rtl:-scale-x-100" aria-hidden="true" /></button>
          )}
          <h2>{t('createPlayer', lang)}</h2>
        </div>

        <div className="box">
          <label htmlFor="player-name" className="name">{t('playerName', lang)}</label>
          <input
            id="player-name"
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={20}
            autoFocus
            placeholder={t('playerNamePlaceholder', lang)}
            aria-describedby="player-name-hint"
          />
          {/* Privacy (owner 11-12): names stay on this device, but a child shouldn't type a full name anyway. */}
          <p id="player-name-hint" className="hint">{t('playerNamePrivacy', lang)}</p>
        </div>

        <div className="box">
          <p className="name">{t('chooseAvatar', lang)}</p>
          <div className="faces">
            {AVATARS.map(({ was, id }) => (
              <button
                key={id}
                onClick={() => setAvatar(was)}
                aria-label={t('selectAvatarLabel', lang, { avatar: avatarName(was, lang) })}
                aria-pressed={avatar === was}
              >
                <Avatar of={was} className="" />
              </button>
            ))}
          </div>
        </div>

        <label className="box yes">
          <input type="checkbox" checked={canRead} onChange={e => setCanRead(e.target.checked)} className="sr-only" />
          {/* No onClick here: the enclosing <label> already toggles the checkbox on any click inside it, so a second
              handler on the track toggled twice and the switch did nothing when tapped (R2 UX 11-26). */}
          <i data-testid="canread-switch" />
          <span>
            <span className="name">{t('canReadLabel', lang)}</span>
            <span className="hint" style={{ display: 'block' }}><Ltr text={t('canReadHint', lang)} lang={lang} /></span>
          </span>
        </label>

        <button onClick={handleCreate} disabled={!canCreate} className="btn" data-kdm-primary="">
          {nameOptional ? t('startPlaying', lang) : t('createPlayer', lang)}
        </button>
        {!name.trim() && <p className="hint" style={{ textAlign: 'center' }}>{t(nameOptional ? 'playerNameOptional' : 'playerNameHint', lang)}</p>}
      </div>
    </div>
  );
}
