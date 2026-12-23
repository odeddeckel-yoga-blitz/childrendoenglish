import { useState, useRef, useCallback, useEffect } from 'react';
import { loadStats, saveStats, statsRaw, loadPlayerRegistry } from '../utils/storage';

/**
 * The playing child's record, safe with a second tab open (review 12-22: each tab kept its own copy and saved it whole,
 * so the older tab wiped the newer tab's answers). Every change is a read-change-write on the record as it is in storage
 * NOW, done at once: when another tab has written it since, the change goes on top of that version.
 *
 *   setStats(updater | stats)      change the current player's record (returns the new record)
 *   setStats(updater | stats, id)  this tab now plays as `id` (null = nobody)
 *   syncStats()                    take over another tab's version, if there is one
 *   adopted                        ref: the version just taken over, for readers that count changes (App clears it)
 */
export default function usePlayerStats(initialStats, initialId = null) {
  const [stats, setState] = useState(initialStats);
  // raw = the stored text as this tab last read or wrote it; anything else in storage was written by another tab
  const [tab] = useState(() => ({ id: initialId || null, stats, raw: statsRaw(initialId) }));
  const adopted = useRef(null);

  const takeOver = useCallback(() => {
    const raw = statsRaw(tab.id);
    if (raw === null || raw === tab.raw) return false;
    tab.raw = raw;
    tab.stats = loadStats(tab.id);
    adopted.current = tab.stats;
    return true;
  }, [tab]);

  const write = useCallback(() => {
    const reg = loadPlayerRegistry();
    // a player deleted in another tab stays deleted; with nobody playing here, another tab's player is not ours to write
    if (tab.id ? !reg?.players?.some((p) => p.id === tab.id) : reg?.activePlayerId) return;
    saveStats(tab.stats, tab.id);
    tab.raw = statsRaw(tab.id);
  }, [tab]);

  const setStats = useCallback((update, playerId) => {
    let changed = true;
    if (playerId !== undefined) { tab.id = playerId || null; tab.raw = statsRaw(tab.id); }
    else changed = takeOver();
    const next = typeof update === 'function' ? update(tab.stats) : update;
    if (next !== tab.stats || changed) {
      tab.stats = next;
      write();
      setState(next);
    }
    return next;
  }, [tab, takeOver, write]);

  const syncStats = useCallback(() => { if (takeOver()) setState(tab.stats); }, [tab, takeOver]);

  // The first load is saved back (a migrated record, the language from ?lang).
  useEffect(() => { write(); }, [write]);

  return { stats, setStats, syncStats, adopted };
}
