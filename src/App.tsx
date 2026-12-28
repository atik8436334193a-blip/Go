import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_LOADOUT,
  DEFAULT_PROFILE,
  EVENTS,
  isBattleRoyaleMode,
  isWeaponUnlocked,
  loadSavedLoadout,
  loadSavedProfile,
  loadSavedSettings,
  MAPS,
  MISSIONS,
  MODES,
  saveLoadout,
  saveProfile,
  saveSettings,
  STORE_ITEMS,
  WEAPON_STORE_ITEMS,
  WEAPONS,
} from './game/catalog';
import { ShadowStrikeEngine } from './game/engine';
import {
  GameMode,
  GameScreen,
  GameSettings,
  HudSnapshot,
  LoadoutConfig,
  MapId,
  MatchResult,
  MenuPanel,
  PlayerProfile,
} from './game/types';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { MatchmakingOverlay } from './components/LobbyModals';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { HudCustomizer } from './components/HudCustomizer';
import { MatchEndModal } from './components/MatchEndModal';

function createInitialHud(loadout: LoadoutConfig): HudSnapshot {
  const w = WEAPONS[loadout.primary];
  return {
    hp: 100,
    maxHp: 100,
    armor: 50,
    maxArmor: 50,
    stamina: 100,
    score: 0,
    teamAlphaScore: 0,
    teamBravoScore: 0,
    targetScore: 25,
    kills: 0,
    deaths: 0,
    headshots: 0,
    shotsFired: 0,
    shotsHit: 0,
    enemiesAlive: 0,
    enemiesTotal: 0,
    targetsRemaining: 0,
    wave: 1,
    combo: 0,
    timeRemaining: 240,
    activeSlot: 'primary',
    weaponId: w.id,
    weaponName: w.name,
    ammo: w.magSize,
    magSize: w.magSize,
    reserve: w.reserveAmmo,
    reloading: false,
    reloadProgress: 0,
    switching: false,
    aiming: false,
    crouching: false,
    sprinting: false,
    grounded: true,
    cameraView: 'tps',
    hitMarker: 'none',
    damageFlash: 0,
    damageAngle: 0,
    crosshairSpread: 8,
    playerState: 'Ready',
    killFeed: [],
    minimapBlips: [],
    playerYaw: 0,
    arenaSize: 84,
    streak: 0,
    statusBanner: '',
    targetLocked: false,
    damageDealt: 0,
    grenades: loadout.grenades || 2,
    grenadeCharging: false,
    grenadeCharge: 0,
    damagePopups: [],
    enemyBars: [],
    shotBadge: null,
    lowHealthPulse: false,
    sliding: false,
    medal: null,
    airdropPhase: 'none',
    waitingCountdown: 0,
    waitingPlayerCount: 30,
    planeProgress: 0,
    altitude: 0,
    verticalSpeed: 0,
    canDeployChute: false,
    chuteDeployed: false,
    planeCameraInterior: false,
    aliveTotal: 30,
    medkits: 2,
    healing: false,
    healProgress: 0,
    autoRun: false,
    zoneActive: false,
    zonePhase: 1,
    zoneRadius: 155,
    zoneCenterX: 0,
    zoneCenterZ: 0,
    zoneNextRadius: 92,
    zoneNextCenterX: 0,
    zoneNextCenterZ: 0,
    zoneTimer: 42,
    zoneShrinking: false,
    outsideZone: false,
    pingMarker: null,
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ShadowStrikeEngine | null>(null);
  const screenRef = useRef<GameScreen>('loading');
  const prevActiveScreenRef = useRef<GameScreen>('playing');

  const [screen, setScreen] = useState<GameScreen>('loading');
  const [loadProgress, setLoadProgress] = useState(12);
  const [menuPanel, setMenuPanel] = useState<MenuPanel>('home');
  const [showHudCustomizer, setShowHudCustomizer] = useState(false);
  const [selectedMode, setSelectedMode] = useState<GameMode>('br');
  const [selectedMap, setSelectedMap] = useState<MapId>('city');
  const [loadout, setLoadout] = useState<LoadoutConfig>(() => loadSavedLoadout());
  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [profile, setProfile] = useState<PlayerProfile>(() => loadSavedProfile());
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(DEFAULT_LOADOUT));
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  const updateProfileState = useCallback((updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      saveProfile(next);
      return next;
    });
  }, []);

  // Mount isolated Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let bootTimer = 0;
    let alive = true;

    setLoadProgress(38);
    const engine = new ShadowStrikeEngine(container, settings, loadout, {
      onHudUpdate: (snap) => {
        if (!alive) return;
        setHud(snap);
        const cur = screenRef.current;
        if (cur !== 'paused' && cur !== 'ended' && cur !== 'menu' && cur !== 'matchmaking') {
          if (snap.airdropPhase === 'waiting' && cur !== 'waiting_island') {
            setScreen('waiting_island');
          } else if (
            (snap.airdropPhase === 'plane' ||
              snap.airdropPhase === 'freefall' ||
              snap.airdropPhase === 'parachute') &&
            cur !== 'airdrop'
          ) {
            setScreen('airdrop');
          } else if (
            snap.airdropPhase === 'none' &&
            (cur === 'waiting_island' || cur === 'airdrop')
          ) {
            setScreen('playing');
          }
        }
      },
      onMatchEnd: (res) => {
        if (!alive) return;
        setMatchResult(res);
        setScreen('ended');
        setProfile((prev) => {
          const isWin = res.outcome === 'victory';
          const earnedXp = 90 + res.kills * 35 + res.headshots * 25 + (isWin ? 140 : 0);
          const earnedCredits = 80 + res.kills * 25 + res.headshots * 20 + (isWin ? 160 : 0);
          const nextXp = prev.xp + earnedXp;
          const rpDelta =
            res.mode === 'ranked'
              ? isWin
                ? 65 + res.kills * 8
                : Math.max(-25, res.kills * 8 - 18)
              : isWin
                ? 15
                : 0;
          const next: PlayerProfile = {
            ...prev,
            xp: nextXp,
            level: Math.floor(nextXp / 500) + 1,
            credits: prev.credits + earnedCredits,
            rankPoints: Math.max(800, prev.rankPoints + rpDelta),
            wins: prev.wins + (isWin ? 1 : 0),
            matchesPlayed: prev.matchesPlayed + 1,
            totalKills: prev.totalKills + res.kills,
            totalHeadshots: prev.totalHeadshots + res.headshots,
            totalDamage: prev.totalDamage + res.damageDealt,
          };
          saveProfile(next);
          return next;
        });
      },
      onContextLost: (lost) => {
        if (alive) setContextLost(lost);
      },
    });
    engineRef.current = engine;

    setLoadProgress(78);
    bootTimer = window.setTimeout(() => {
      if (!alive) return;
      setLoadProgress(100);
      window.setTimeout(() => {
        if (alive) setScreen('menu');
      }, 180);
    }, 360);

    return () => {
      alive = false;
      clearTimeout(bootTimer);
      engine.dispose();
      engineRef.current = null;
    };
    // Initialize WebGL renderer strictly once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateLoadout = useCallback((next: LoadoutConfig) => {
    setLoadout(next);
    saveLoadout(next);
    engineRef.current?.updateLoadout(next);
    engineRef.current?.playUiSound();
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handlePanelChange = useCallback((panel: MenuPanel) => {
    setMenuPanel(panel);
    engineRef.current?.setMenuPanel(panel);
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    setSelectedMode(mode);
    engineRef.current?.playUiSound();
  }, []);

  const handleSelectMap = useCallback((map: MapId) => {
    setSelectedMap(map);
    engineRef.current?.loadMap(map);
    engineRef.current?.playUiSound();
  }, []);

  const handleStartMatch = useCallback(() => {
    engineRef.current?.unlockAudio();
    setMatchResult(null);
    if (isBattleRoyaleMode(selectedMode)) {
      setScreen('matchmaking');
      return;
    }
    setScreen('character_loading');
    setLoadProgress(25);
    window.setTimeout(() => setLoadProgress(72), 180);
    window.setTimeout(() => {
      engineRef.current?.startMatch(selectedMode, selectedMap);
      setLoadProgress(100);
      setScreen('playing');
    }, 440);
  }, [selectedMode, selectedMap]);

  const handleMatchmakingComplete = useCallback(() => {
    setMatchResult(null);
    engineRef.current?.startWaitingIsland(selectedMode, selectedMap);
    setScreen('waiting_island');
  }, [selectedMode, selectedMap]);

  const handleMatchmakingCancel = useCallback(() => {
    setScreen('menu');
  }, []);

  const handlePause = useCallback(() => {
    prevActiveScreenRef.current = screenRef.current;
    setScreen('paused');
    engineRef.current?.setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    const resumeTo = prevActiveScreenRef.current;
    setScreen(
      resumeTo === 'waiting_island' || resumeTo === 'airdrop' ? resumeTo : 'playing'
    );
    engineRef.current?.setPaused(false);
  }, []);

  const handleReturnToMenu = useCallback(() => {
    engineRef.current?.returnToMenu();
    setMatchResult(null);
    setMenuPanel('home');
    engineRef.current?.setMenuPanel('home');
    setScreen('menu');
  }, []);

  const handleToggleView = useCallback(() => {
    const nextView = engineRef.current?.toggleViewMode();
    if (nextView) {
      setHud((prev) => ({ ...prev, cameraView: nextView }));
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    handleUpdateSettings({ ...settings, muted: !settings.muted });
  }, [settings, handleUpdateSettings]);

  const handleBuyItem = useCallback(
    (itemId: string) => {
      const item = STORE_ITEMS.find((s) => s.id === itemId);
      if (!item) return;
      if (profile.ownedItems.includes(itemId) || profile.credits < item.priceCredits) {
        return;
      }
      updateProfileState((prev) => {
        if (prev.ownedItems.includes(itemId) || prev.credits < item.priceCredits) {
          return prev;
        }
        return {
          ...prev,
          credits: prev.credits - item.priceCredits,
          ownedItems: [...prev.ownedItems, itemId],
          equippedSkinId: item.category === 'skin' ? itemId : prev.equippedSkinId,
        };
      });
      if (item.characterId) {
        handleUpdateLoadout({ ...loadout, character: item.characterId });
      } else if (item.category === 'skin') {
        handleUpdateLoadout({ ...loadout, weaponSkinId: itemId });
      } else {
        engineRef.current?.playUiSound();
      }
    },
    [profile.ownedItems, profile.credits, loadout, handleUpdateLoadout, updateProfileState]
  );

  const handleEquipItem = useCallback(
    (itemId: string) => {
      const item = STORE_ITEMS.find((s) => s.id === itemId);
      if (!item) return;
      if (item.characterId) {
        handleUpdateLoadout({ ...loadout, character: item.characterId });
        setMenuPanel('character');
        engineRef.current?.setMenuPanel('character');
      } else {
        updateProfileState((prev) => ({ ...prev, equippedSkinId: itemId }));
        handleUpdateLoadout({ ...loadout, weaponSkinId: itemId });
      }
    },
    [loadout, handleUpdateLoadout, updateProfileState]
  );

  const handleEquipSkin = useCallback(
    (skinId: string) => {
      updateProfileState((prev) => ({ ...prev, equippedSkinId: skinId }));
      handleUpdateLoadout({ ...loadout, weaponSkinId: skinId });
    },
    [loadout, handleUpdateLoadout, updateProfileState]
  );

  const handleBuyWeapon = useCallback(
    (weaponItemId: string) => {
      const w = WEAPON_STORE_ITEMS.find((x) => x.id === weaponItemId);
      if (!w || w.unlockType !== 'credits') return;
      const alreadyOwned = (profile.ownedWeapons || DEFAULT_PROFILE.ownedWeapons || []).includes(
        weaponItemId
      );
      if (alreadyOwned || profile.credits < w.priceCredits) return;

      updateProfileState((prev) => {
        const owned = prev.ownedWeapons || DEFAULT_PROFILE.ownedWeapons || [];
        if (owned.includes(weaponItemId) || prev.credits < w.priceCredits) {
          return prev;
        }
        return {
          ...prev,
          credits: prev.credits - w.priceCredits,
          ownedWeapons: [...owned, weaponItemId],
          equippedPrimaryId:
            w.slot === 'primary' ? weaponItemId : prev.equippedPrimaryId,
          equippedSecondaryId:
            w.slot === 'secondary' ? weaponItemId : prev.equippedSecondaryId,
        };
      });

      const nextLoadout =
        w.slot === 'primary'
          ? { ...loadout, primary: w.baseWeaponId }
          : { ...loadout, secondary: w.baseWeaponId };
      handleUpdateLoadout(nextLoadout);
      engineRef.current?.playUiSound();
    },
    [profile.ownedWeapons, profile.credits, loadout, handleUpdateLoadout, updateProfileState]
  );

  const handleEquipWeapon = useCallback(
    (weaponItemId: string) => {
      const w = WEAPON_STORE_ITEMS.find((x) => x.id === weaponItemId);
      if (!w || !isWeaponUnlocked(w, profile)) return;
      updateProfileState((prev) => ({
        ...prev,
        equippedPrimaryId:
          w.slot === 'primary' ? weaponItemId : prev.equippedPrimaryId,
        equippedSecondaryId:
          w.slot === 'secondary' ? weaponItemId : prev.equippedSecondaryId,
      }));
      const nextLoadout =
        w.slot === 'primary'
          ? { ...loadout, primary: w.baseWeaponId }
          : { ...loadout, secondary: w.baseWeaponId };
      handleUpdateLoadout(nextLoadout);
      engineRef.current?.playUiSound();
    },
    [profile, loadout, handleUpdateLoadout, updateProfileState]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      const m = MISSIONS.find((x) => x.id === missionId);
      if (!m) return;
      updateProfileState((prev) => {
        if (prev.claimedMissions.includes(missionId)) return prev;
        const nextXp = prev.xp + m.rewardXp;
        return {
          ...prev,
          credits: prev.credits + m.rewardCredits,
          xp: nextXp,
          level: Math.floor(nextXp / 500) + 1,
          claimedMissions: [...prev.claimedMissions, missionId],
        };
      });
      engineRef.current?.playUiSound();
    },
    [updateProfileState]
  );

  const handleClaimEvent = useCallback(
    (eventId: string) => {
      const ev = EVENTS.find((x) => x.id === eventId);
      if (!ev) return;
      updateProfileState((prev) => {
        if (prev.claimedEvents.includes(eventId)) return prev;
        return {
          ...prev,
          credits: prev.credits + ev.rewardCredits,
          claimedEvents: [...prev.claimedEvents, eventId],
        };
      });
      engineRef.current?.playUiSound();
    },
    [updateProfileState]
  );

  const handleToggleFavoriteBot = useCallback(
    (botId: string) => {
      updateProfileState((prev) => {
        const exists = prev.favoriteBots.includes(botId);
        return {
          ...prev,
          favoriteBots: exists
            ? prev.favoriteBots.filter((id) => id !== botId)
            : [...prev.favoriteBots, botId],
        };
      });
      engineRef.current?.playUiSound();
    },
    [updateProfileState]
  );

  const handleUpdateCallsign = useCallback(
    (callsign: string) => {
      updateProfileState((prev) => ({ ...prev, callsign }));
      engineRef.current?.playUiSound();
    },
    [updateProfileState]
  );

  // Global keyboard shortcuts (Esc pause/resume, Enter to Start Match from home menu)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (screen === 'playing' || screen === 'waiting_island' || screen === 'airdrop') {
          handlePause();
        } else if (screen === 'paused') {
          handleResume();
        } else if (screen === 'matchmaking') {
          handleMatchmakingCancel();
        } else if (screen === 'menu' && menuPanel !== 'home') {
          handlePanelChange('home');
        }
      } else if (e.code === 'Enter' && screen === 'menu' && menuPanel === 'home') {
        handleStartMatch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    screen,
    menuPanel,
    handlePause,
    handleResume,
    handleMatchmakingCancel,
    handlePanelChange,
    handleStartMatch,
  ]);

  const showActiveHud =
    screen === 'waiting_island' ||
    screen === 'airdrop' ||
    screen === 'playing' ||
    screen === 'paused';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090d13]">
      {/* Isolated full-bleed WebGL canvas container (never re-mounted on React UI updates) */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {contextLost && (
        <div className="fixed inset-0 z-50 bg-[#090d13]/95 flex flex-col items-center justify-center p-6 text-center">
          <h2 className="font-display font-bold text-xl uppercase tracking-wider text-amber-400 mb-2">
            Graphics Context Interrupted
          </h2>
          <p className="text-sm text-slate-300 max-w-sm">
            WebGL rendering paused by the browser. Reload the page to restore the 3D battlefield.
          </p>
        </div>
      )}

      {screen === 'loading' && (
        <LoadingScreen
          title="Initializing Battlefield"
          subtitle="Compiling PBR materials & 3D operator rigs"
          progress={loadProgress}
        />
      )}

      {screen === 'character_loading' && (
        <LoadingScreen
          title={`Deploying · ${MODES[selectedMode].name}`}
          subtitle={MAPS[selectedMap].name}
          progress={loadProgress}
        />
      )}

      {screen === 'menu' && (
        <MainMenu
          panel={menuPanel}
          selectedMode={selectedMode}
          selectedMap={selectedMap}
          loadout={loadout}
          settings={settings}
          profile={profile}
          onPanelChange={handlePanelChange}
          onSelectMode={handleSelectMode}
          onSelectMap={handleSelectMap}
          onUpdateLoadout={handleUpdateLoadout}
          onUpdateSettings={handleUpdateSettings}
          onPlay={handleStartMatch}
          onBuyItem={handleBuyItem}
          onEquipItem={handleEquipItem}
          onBuyWeapon={handleBuyWeapon}
          onEquipWeapon={handleEquipWeapon}
          onEquipSkin={handleEquipSkin}
          onClaimMission={handleClaimMission}
          onClaimEvent={handleClaimEvent}
          onToggleFavoriteBot={handleToggleFavoriteBot}
          onUpdateCallsign={handleUpdateCallsign}
          onOpenHudCustomizer={() => setShowHudCustomizer(true)}
        />
      )}

      {screen === 'matchmaking' && (
        <MatchmakingOverlay
          mode={selectedMode}
          map={selectedMap}
          onCancel={handleMatchmakingCancel}
          onComplete={handleMatchmakingComplete}
        />
      )}

      {showActiveHud && (
        <GameHud
          hud={hud}
          mode={selectedMode}
          settings={settings}
          onJoystick={(x, y) => engineRef.current?.setVirtualJoystick(x, y)}
          onLookDelta={(dx, dy) => engineRef.current?.addLookDelta(dx, dy)}
          onFire={(active) => engineRef.current?.setTouchFire(active)}
          onAim={(active) => engineRef.current?.setTouchAim(active)}
          onJump={() => engineRef.current?.triggerJump()}
          onCrouch={() => engineRef.current?.toggleTouchCrouch()}
          onReload={() => engineRef.current?.triggerReload()}
          onSwitch={() => engineRef.current?.triggerSwitchWeapon()}
          onGrenadeStart={() => engineRef.current?.startGrenadeCharge()}
          onGrenadeRelease={() => engineRef.current?.releaseGrenadeCharge()}
          onPause={handlePause}
          onToggleView={handleToggleView}
          onToggleMute={handleToggleMute}
          onToggleAutoAim={() =>
            handleUpdateSettings({
              ...settings,
              autoAimAssist: !settings.autoAimAssist,
            })
          }
          onRequestPointerLock={() => engineRef.current?.requestPointerLock()}
          onBoardPlane={() => engineRef.current?.startAirplaneDrop()}
          onJumpPlane={() => engineRef.current?.jumpFromPlane()}
          onDeployChute={() => engineRef.current?.deployParachute()}
          onTogglePlaneCam={() => engineRef.current?.togglePlaneCamera()}
          onSkipAirdrop={() => engineRef.current?.skipAirdropToGround()}
          onHeal={() => engineRef.current?.startHeal()}
          onToggleAutoRun={() => engineRef.current?.toggleAutoRun()}
          onPing={() => engineRef.current?.placePing()}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          settings={settings}
          onResume={handleResume}
          onRestart={handleStartMatch}
          onMenu={handleReturnToMenu}
          onUpdateSettings={handleUpdateSettings}
          onOpenHudCustomizer={() => setShowHudCustomizer(true)}
        />
      )}

      {showHudCustomizer && (
        <HudCustomizer
          initialLayout={settings.hudLayout}
          onSave={(hudLayout) => {
            handleUpdateSettings({ ...settings, hudLayout });
            setShowHudCustomizer(false);
          }}
          onCancel={() => setShowHudCustomizer(false)}
        />
      )}

      {screen === 'ended' && matchResult && (
        <MatchEndModal
          result={matchResult}
          onPlayAgain={handleStartMatch}
          onMainMenu={handleReturnToMenu}
        />
      )}
    </div>
  );
}
