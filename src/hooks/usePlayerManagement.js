import { useState, useCallback } from 'react';
import { loadStats, loadPlayerRegistry, savePlayerRegistry, addPlayer, removePlayer, resetPlayerProgress, updatePlayerProfile } from '../utils/storage';
import { analytics } from '../utils/analytics';
import { sendLearn } from '../utils/learnBeacon';

// The stored registry's active player is whoever was picked LAST in any tab; this tab keeps playing as its own.
const keepOwn = (reg, own) => (reg?.players?.some((p) => p.id === own) ? { ...reg, activePlayerId: own } : { ...reg });

export default function usePlayerManagement({ navigate, setStats }) {
  const [playerRegistry, setPlayerRegistry] = useState(() => {
    const reg = loadPlayerRegistry();
    return reg;
  });

  const activePlayer = playerRegistry?.players.find(p => p.id === playerRegistry.activePlayerId) || null;

  const handleCreatePlayer = useCallback((name, avatar, canRead, autoName = false) => {
    const id = addPlayer(name, avatar, canRead, autoName);
    const reg = loadPlayerRegistry();
    if (reg.players.length === 1) {
      sendLearn('onb', autoName ? 'create_noname' : 'create_done');
      // B1 diagnostic (12-12): create_pre = the first player was made with "can read" off (pre-reader share; a count only).
      if (canRead === false) sendLearn('onb', 'create_pre');
    }
    reg.activePlayerId = id;
    savePlayerRegistry(reg);
    setPlayerRegistry({ ...reg });
    const newStats = loadStats(id);
    // Preserve language preference selected before player creation
    setStats(prev => ({ ...newStats, uiLanguage: prev.uiLanguage || newStats.uiLanguage, hasSeenOnboarding: true }), id);
    analytics.playerCreate();
    navigate('menu');
  }, [navigate, setStats]);

  const handleSelectPlayer = useCallback((playerId) => {
    const reg = loadPlayerRegistry();
    if (!reg) return;
    reg.activePlayerId = playerId;
    savePlayerRegistry(reg);
    setPlayerRegistry({ ...reg });
    const playerStats = loadStats(playerId);
    setStats(playerStats, playerId);
    if (!playerStats.hasSeenOnboarding && playerStats.totalQuizzes === 0) {
      navigate('onboarding');
    } else {
      navigate('menu');
    }
  }, [navigate, setStats]);

  const handleUpdatePlayer = useCallback((id, updates) => {
    updatePlayerProfile(id, updates);
    setPlayerRegistry((cur) => keepOwn(loadPlayerRegistry(), cur?.activePlayerId));
  }, []);

  const handleResetPlayer = useCallback((id) => {
    resetPlayerProgress(id);
    if (playerRegistry?.activePlayerId === id) {
      setStats(loadStats(id), id);
    }
  }, [playerRegistry?.activePlayerId, setStats]);

  const handleDeletePlayer = useCallback((id) => {
    removePlayer(id);
    const reg = loadPlayerRegistry();
    setPlayerRegistry((cur) => (reg ? keepOwn(reg, cur?.activePlayerId) : null));
    if (!reg || reg.players.length === 0) {
      // nobody left: this tab must not hold (and save again) the deleted player's record; the language stays
      setStats((prev) => ({ ...loadStats(), uiLanguage: prev.uiLanguage }), null);
      navigate('playerCreate');
      return;
    }
    if (playerRegistry?.activePlayerId === id && reg?.activePlayerId) {
      setStats(loadStats(reg.activePlayerId), reg.activePlayerId);
    }
  }, [playerRegistry?.activePlayerId, navigate, setStats]);

  return {
    playerRegistry,
    setPlayerRegistry,
    activePlayer,
    handleCreatePlayer,
    handleSelectPlayer,
    handleUpdatePlayer,
    handleResetPlayer,
    handleDeletePlayer,
  };
}
