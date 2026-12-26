import { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { t } from '../utils/i18n';
import { sendLearn } from '../utils/learnBeacon';
import { AVATARS, avatarName } from '../utils/avatars';
import Avatar from './Avatar';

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
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2.5 rounded-xl hover:bg-slate-100 transition-colors"
            aria-label={t('backToMenu', lang)}
          >
            <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </button>
        )}
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{t('createPlayer', lang)}</h2>
      </div>

      {/* Name input */}
      <div className="glass rounded-2xl p-5 space-y-3">
        <label htmlFor="player-name" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          {t('playerName', lang)}
        </label>
        <input
          id="player-name"
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          maxLength={20}
          autoFocus
          className="w-full px-4 py-3 rounded-xl bg-white/70 border border-slate-200
                     text-lg text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-2
                     focus:ring-blue-400 transition-all"
          placeholder={t('playerNamePlaceholder', lang)}
          aria-describedby="player-name-hint"
        />
        {/* Privacy (owner 11-12): names stay on this device, but a child shouldn't type a full name anyway. */}
        <p id="player-name-hint" className="text-sm text-slate-600 dark:text-slate-300">{t('playerNamePrivacy', lang)}</p>
      </div>

      {/* Avatar picker */}
      <div className="glass rounded-2xl p-5 space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t('chooseAvatar', lang)}</p>
        <div className="grid grid-cols-6 gap-2">
          {AVATARS.map(({ was, id }) => (
            <button
              key={id}
              onClick={() => setAvatar(was)}
              aria-label={t('selectAvatarLabel', lang, { avatar: avatarName(was, lang) })}
              aria-pressed={avatar === was}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all
                         ${avatar === was
                           ? 'bg-blue-100 ring-2 ring-blue-500 scale-110'
                           : 'bg-white/60 hover:bg-white/80 active:scale-95'}`}
            >
              <Avatar of={was} className="w-11 h-11" />
            </button>
          ))}
        </div>
      </div>

      {/* Can read toggle */}
      <div className="glass rounded-2xl p-5">
        <label className="flex items-start gap-3 cursor-pointer">
          <div className="relative shrink-0 mt-0.5">
            <input
              type="checkbox"
              checked={canRead}
              onChange={e => setCanRead(e.target.checked)}
              className="sr-only"
            />
            {/* No onClick here: the enclosing <label> already toggles the checkbox on any click inside it, so a second
                handler on the track toggled twice and the switch did nothing when tapped (R2 UX 11-26). */}
            <div
              data-testid="canread-switch"
              className={`w-11 h-6 rounded-full transition-colors ${canRead ? 'bg-blue-500' : 'bg-slate-300'}`}
            >
              <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${canRead ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t('canReadLabel', lang)}</p>
            <p className="text-xs text-slate-500">{t('canReadHint', lang)}</p>
          </div>
        </label>
      </div>

      {/* Create button */}
      <button
        onClick={handleCreate}
        disabled={!canCreate}
        className="w-full py-3.5 px-6 bg-blue-600 text-white rounded-xl font-semibold text-lg
                   hover:bg-blue-700 active:scale-95 transition-all
                   disabled:opacity-40 disabled:active:scale-100"
      >
        {nameOptional ? t('startPlaying', lang) : t('createPlayer', lang)}
      </button>
      {!name.trim() && (
        <p className="text-center text-sm text-slate-400">
          {t(nameOptional ? 'playerNameOptional' : 'playerNameHint', lang)}
        </p>
      )}
    </div>
  );
}
