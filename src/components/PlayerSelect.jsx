import { Plus, Settings } from 'lucide-react';
import { t } from '../utils/i18n';
import Avatar from './Avatar';
import AppHeader from './AppHeader';

/** Two or more children on this device: who is playing? One tap on a picture goes on; the one who played last stands out. */
export default function PlayerSelect({ players, activePlayerId, lang = 'en', onSelectPlayer, onManage, onAddPlayer }) {
  return (
    <div>
      <AppHeader lang={lang} />
      <h1>{t('whoIsPlaying', lang)}</h1>
      <div className="players" style={{ margin: '14px 0' }}>
        {players.map((player) => (
          <button key={player.id} onClick={() => onSelectPlayer(player.id)} className={player.id === activePlayerId ? 'last' : ''}>
            <Avatar of={player.avatar} className="" />
            <b dir="auto">{player.name}</b>
          </button>
        ))}
        <button onClick={onAddPlayer} className="add">
          <Plus aria-hidden="true" />
          <b>{t('addPlayer', lang)}</b>
        </button>
      </div>
      <div className="links">
        <button onClick={onManage}><Settings className="w-5 h-5 me-2" aria-hidden="true" />{t('managePlayers', lang)}</button>
      </div>
    </div>
  );
}
