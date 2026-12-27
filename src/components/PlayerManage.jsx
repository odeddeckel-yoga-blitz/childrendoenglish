import { useState, useRef, useCallback } from 'react';
import { ArrowLeft, Trash2, RotateCcw, Plus, Pencil, Check, X, Download, Upload, TriangleAlert } from 'lucide-react';
import { t } from '../utils/i18n';
import { exportAllData, importAllData, deletedByDeleteAll } from '../utils/storage';
import useFocusTrap from '../hooks/useFocusTrap';
import Avatar from './Avatar';
import { AVATARS, avatarName, avatarOf } from '../utils/avatars';

export default function PlayerManage({ players, lang = 'en', onUpdatePlayer, onResetPlayer, onDeletePlayer, onAddPlayer, onBack }) {
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'delete'|'reset'|'deleteAll', playerId }
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [importMsg, setImportMsg] = useState(null); // { type: 'success'|'error', text }
  const fileInputRef = useRef(null);
  const confirmModalRef = useRef(null);
  const closeConfirm = useCallback(() => setConfirmAction(null), []);
  useFocusTrap(confirmModalRef, !!confirmAction, closeConfirm);

  const startEdit = (player) => {
    setEditingId(player.id);
    setEditName(player.name);
    setEditAvatar(player.avatar);
  };

  const saveEdit = (player) => {
    onUpdatePlayer(player.id, { name: editName.trim() || player.name, avatar: editAvatar });
    setEditingId(null);
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'deleteAll') {
      // Delete every key this site writes (app, games, word pages: childrendoenglish-*,
      // cde_*, cde-*) instead of clearing other sites' storage on the same origin. A fixed
      // list missed newer keys (cde_seen, cde_lang, cde_class_unit…). cde_internal stays:
      // it is the owner's own "don't count this device" flag, not a child's data.
      for (const name of ['localStorage', 'sessionStorage']) {
        try {
          const store = window[name]; // reading the property itself throws when storage is blocked
          const keys = [];
          for (let i = 0; i < store.length; i++) keys.push(store.key(i));
          keys.filter(deletedByDeleteAll).forEach((k) => store.removeItem(k));
        } catch { /* storage blocked */ }
      }
      window.location.reload();
      return;
    }
    if (confirmAction.type === 'delete') {
      onDeletePlayer(confirmAction.playerId);
    } else {
      onResetPlayer(confirmAction.playerId);
    }
    setConfirmAction(null);
  };

  const confirmPlayer = confirmAction && players.find(p => p.id === confirmAction.playerId);

  const handleExport = () => {
    const data = exportAllData();
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `childrendoenglish-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        const result = importAllData(data);
        if (result.success) {
          setImportMsg({ type: 'success', text: t('importSuccess', lang) });
          setTimeout(() => window.location.reload(), 1200);
        } else {
          setImportMsg({ type: 'error', text: t(result.error, lang) });
        }
      } catch {
        setImportMsg({ type: 'error', text: t('importInvalidJson', lang) });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2.5 rounded-xl hover:bg-slate-100 transition-colors" aria-label={t('backToMenu', lang)}>
          <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
        </button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{t('managePlayers', lang)}</h2>
      </div>

      {/* Player list */}
      <div className="space-y-3">
        {players.map(player => (
          <div key={player.id} className="glass rounded-2xl p-4 space-y-3">
            {editingId === player.id ? (
              /* Edit mode */
              <>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    maxLength={20}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm
                               focus:outline-hidden focus:ring-2 focus:ring-blue-400"
                    autoFocus
                  />
                  <button onClick={() => saveEdit(player)} className="p-2 rounded-lg bg-emerald-100 text-emerald-600 hover:bg-emerald-200 transition-colors">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => setEditingId(null)} className="p-2 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {AVATARS.map(({ was, id }) => (
                    <button
                      key={id}
                      onClick={() => setEditAvatar(was)}
                      aria-label={t('selectAvatarLabel', lang, { avatar: avatarName(was, lang) })}
                      aria-pressed={avatarOf(editAvatar).id === id}
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all
                                 ${avatarOf(editAvatar).id === id ? 'bg-blue-100 ring-2 ring-blue-500' : 'bg-white/60 hover:bg-white/80'}`}
                    >
                      <Avatar of={was} className="w-10 h-10" />
                    </button>
                  ))}
                </div>
                {/* canRead toggle */}
                <button
                  onClick={() => onUpdatePlayer(player.id, { canRead: !player.canRead })}
                  className={`w-full py-2 px-3 rounded-lg text-sm font-medium transition-all
                             ${player.canRead
                               ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                               : 'bg-slate-50 text-slate-600 border border-slate-200'}`}
                >
                  {t('canReadLabel', lang)}: {player.canRead ? <Check className="w-4 h-4 inline -mt-0.5" aria-hidden="true" /> : <X className="w-4 h-4 inline -mt-0.5" aria-hidden="true" />}
                </button>
              </>
            ) : (
              /* View mode */
              <>
                <div className="flex items-center gap-3">
                  <Avatar of={player.avatar} className="w-11 h-11" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{player.name}</p>
                    <p className="text-xs text-slate-400">
                      {t('canReadLabel', lang)}: {player.canRead ? <Check className="w-4 h-4 inline -mt-0.5" aria-hidden="true" /> : <X className="w-4 h-4 inline -mt-0.5" aria-hidden="true" />}
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(player)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                    aria-label={t('editPlayer', lang)}
                  >
                    <Pencil className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmAction({ type: 'reset', playerId: player.id })}
                    className="flex-1 py-2 rounded-lg border border-amber-300 text-amber-600 text-sm font-medium
                               hover:bg-amber-50 active:scale-95 transition-all flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> {t('resetProgress', lang)}
                  </button>
                  <button
                    onClick={() => setConfirmAction({ type: 'delete', playerId: player.id })}
                    disabled={players.length <= 1}
                    className="flex-1 py-2 rounded-lg border border-rose-300 text-rose-600 text-sm font-medium
                               hover:bg-rose-50 active:scale-95 transition-all flex items-center justify-center gap-1.5
                               disabled:opacity-30 disabled:active:scale-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {t('deletePlayer', lang)}
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Add player */}
      <button
        onClick={onAddPlayer}
        className="w-full py-3 px-6 rounded-xl border-2 border-dashed border-slate-300
                   text-slate-500 font-semibold hover:bg-slate-50 active:scale-95 transition-all
                   flex items-center justify-center gap-2"
      >
        <Plus className="w-5 h-5" /> {t('addPlayer', lang)}
      </button>

      {/* Export / Import */}
      <div className="flex gap-3">
        <button
          onClick={handleExport}
          className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-600 dark:text-slate-300 text-sm font-medium
                     hover:bg-slate-50 active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <Download className="w-4 h-4" /> {t('exportData', lang)}
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-600 dark:text-slate-300 text-sm font-medium
                     hover:bg-slate-50 active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <Upload className="w-4 h-4" /> {t('importData', lang)}
        </button>
        <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
      </div>

      {importMsg && (
        <p className={`text-center text-sm font-medium ${importMsg.type === 'success' ? 'text-emerald-600' : 'text-rose-600'}`}>
          {importMsg.text}
        </p>
      )}

      {/* Delete all data */}
      <button
        onClick={() => setConfirmAction({ type: 'deleteAll' })}
        className="w-full py-2.5 rounded-xl border border-rose-300 text-rose-600 text-sm font-medium
                   hover:bg-rose-50 active:scale-95 transition-all flex items-center justify-center gap-1.5"
      >
        <Trash2 className="w-4 h-4" /> {t('deleteAllData', lang)}
      </button>

      {/* Confirmation modal */}
      {confirmAction && (confirmPlayer || confirmAction.type === 'deleteAll') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setConfirmAction(null)}>
          <div ref={confirmModalRef} role="dialog" aria-modal="true" className="glass rounded-2xl p-6 max-w-sm w-full space-y-4 text-center" onClick={e => e.stopPropagation()}>
            {confirmAction.type === 'deleteAll' ? (
              <>
                <TriangleAlert className="w-9 h-9 mx-auto text-amber-500" aria-hidden="true" />
                <p className="text-slate-700 dark:text-slate-200 font-medium">{t('deleteAllConfirm', lang)}</p>
              </>
            ) : (
              <>
                <Avatar of={confirmPlayer.avatar} className="w-11 h-11 mx-auto" />
                <p className="text-slate-700 dark:text-slate-200 font-medium">
                  {confirmAction.type === 'delete'
                    ? t('deleteConfirm', lang, { name: confirmPlayer.name })
                    : t('resetConfirm', lang, { name: confirmPlayer.name })}
                </p>
              </>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 dark:text-slate-300 font-semibold
                           hover:bg-slate-50 active:scale-95 transition-all"
              >
                {t('cancel', lang)}
              </button>
              <button
                onClick={handleConfirm}
                className={`flex-1 py-2.5 rounded-xl text-white font-semibold active:scale-95 transition-all
                           ${confirmAction.type === 'reset' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-rose-500 hover:bg-rose-600'}`}
              >
                {confirmAction.type === 'deleteAll'
                  ? t('deleteAllData', lang)
                  : confirmAction.type === 'delete'
                    ? t('deletePlayer', lang)
                    : t('resetProgress', lang)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
