import { useEffect, useRef, useState } from 'react';
import { Award, Flag, Handshake, Sparkles, Swords, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { ExpeditionView } from './components/ExpeditionView';
import { CombatArenaView } from './components/expedition/CombatArenaView';
import { HandbookModal } from './components/HandbookModal';
import { PassportBooklet } from './components/PassportBooklet';
import { CoverAnimPhase, PassportCover } from './components/PassportCover';
import { PrologueSequence } from './components/PrologueSequence';
import { SettingsModal } from './components/SettingsModal';
import { SynergyManualModal } from './components/SynergyManualModal';
import { WorldTravelSequence } from './components/WorldTravelSequence';
import {
  COURIER_MAP,
  HIDDEN_STAMP_ID_SET,
  VISA_STAMPS,
  WORLD_MAP,
} from './game/data';
import {
  addCourierBondXp,
  addWardSealToRun,
  advanceToNextWard,
  applyAnomalyChoice,
  applyDirectiveProgress,
  applyStatReAudit,
  buyDutyFreeAtelierItem,
  buyDutyFreeRequisition,
  buyDutyFreeSupply,
  calculateRunMileageXp,
  claimCompendiumEntry,
  claimDailyCheckIn,
  claimDirective,
  claimJointRaidChest,
  claimMileageTier,
  claimRestrictionQuest,
  completeCalibrationDuel,
  computeCombatRewards,
  computeCourierStats,
  craftCourierFoil,
  createCalibrationDuelCombat,
  createCombatEncounter,
  createJointRaidCombat,
  createShopInventory,
  dismissPendingRelay,
  endPlayerTurn,
  equipCourierCharter,
  equipPassportTrim,
  evaluateRestrictionQuests,
  evaluateVisaStamps,
  evaluateWorldClearanceMissions,
  exchangeAllPostcards,
  executeBraceAndShift,
  executeCourierAction,
  executeEscortAssistStrike,
  executeRelayStrike,
  getRunSquadIds,
  getTodayDateStr,
  grantCourierXp,
  loadTravelItinerary,
  performBannerSummon,
  pickDraftCourier,
  pickRandomAnomaly,
  recordCompendiumDiscovery,
  recordJointRaidDispatch,
  refreshDutyFreeShop,
  registerFellowEnvoy,
  removeFellowEnvoy,
  rerollCourierTraitsDetailed,
  resolveEnemyTurn,
  resolveNextEnemyStep,
  restockDutyFreeRequisition,
  rollSealChoices,
  saveTravelItinerary,
  selectConsularEscort,
  startRun,
  swapEscortForDownedCourier,
  synthesizeRunSeals,
  toggleCourierFoil,
  toggleSelectedPact,
  updateBearerProfile,
  updateCourierCosmetic,
  useCombatConsumable,
  useFieldManual,
  useScoutFlare,
} from './game/engine';
import {
  AnomalyChoice,
  BearerProfile,
  CombatState,
  CompendiumState,
  CourierBaseStats,
  CourierCosmetic,
  DescriptionMode,
  DivisionFocus,
  ElementalReactionId,
  FateDieRoll,
  FellowEnvoy,
  GameMode,
  PassportCoverTrim,
  PassportTab,
  PlayerSaveState,
  PullResultItem,
  RunState,
  StatGrade,
  SummonBannerType,
  TraitRarity,
  UserSettings,
  WardSealDef,
  WorldId,
} from './game/types';
import { soundFx } from './utils/audio';
import {
  AuthActionResult,
  AuthStorageMode,
  AuthUser,
  changeAccountPassword,
  fetchCurrentSession,
  signOutAccount,
  syncCloudSave,
} from './utils/authClient';
import { publishOwnPassport, sendDirectoryPostcard } from './utils/envoyDirectory';
import {
  getAccountSaveKey,
  GUEST_SAVE_KEY,
  loadScopedSaveState,
  persistScopedSaveState,
  resetScopedSaveState,
} from './utils/storage';

type AppScreen = 'cover' | 'booklet' | 'expedition' | 'social_combat';

interface TravelOverlayState {
  worldId: WorldId;
  leaderCourierId: string;
  onDone: () => void;
}

interface SocialEncounterState {
  kind: 'duel' | 'raid';
  envoyId: string;
  envoyName: string;
  combat: CombatState;
  dummyRun: RunState;
  resultSummary: null | {
    won: boolean;
    marksEarned: number;
    playerDamage?: number;
    partnerDamage?: number;
    combinedDamage?: number;
    newlyUnlockedStamps: string[];
  };
}

function isAutostartUrl(): boolean {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1'
  );
}

export default function App() {
  // Load Guest save strictly ONCE on initial mount (avoiding duplicate disk reads/migrations)
  const initialSaveRef = useRef<PlayerSaveState | null>(null);
  if (!initialSaveRef.current) {
    initialSaveRef.current = refreshDutyFreeShop(loadScopedSaveState(GUEST_SAVE_KEY));
  }

  const [save, setSave] = useState<PlayerSaveState>(() => initialSaveRef.current!);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authMode, setAuthMode] = useState<AuthStorageMode>('cloud');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');
  const saveRef = useRef<PlayerSaveState>(save);
  saveRef.current = save;
  const skipNextCloudSyncRef = useRef<boolean>(false);
  const activeScopeKey = authUser ? getAccountSaveKey(authUser.id) : GUEST_SAVE_KEY;

  const [screen, setScreen] = useState<AppScreen>(() =>
    isAutostartUrl() ? 'booklet' : 'cover'
  );
  const [coverAnimPhase, setCoverAnimPhase] = useState<CoverAnimPhase>('closed');
  const [coverDissolving, setCoverDissolving] = useState(false);
  const [bookletEntering, setBookletEntering] = useState(false);
  const [bookletExiting, setBookletExiting] = useState(false);
  const coverTimerRef = useRef<number | null>(null);
  const coverCrossTimerRef = useRef<number | null>(null);
  const [activeTab, setActiveTab] = useState<PassportTab>('identity');
  const [run, setRun] = useState<RunState | null>(null);
  const [prologueOpen, setPrologueOpen] = useState<boolean>(() => {
    if (isAutostartUrl()) return false;
    return !initialSaveRef.current!.prologueSeen;
  });
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [synergyManualOpen, setSynergyManualOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [travelOverlay, setTravelOverlay] = useState<TravelOverlayState | null>(null);
  const [combatSpeed, setCombatSpeed] = useState<1 | 2>(1);
  const [socialEncounter, setSocialEncounter] = useState<SocialEncounterState | null>(null);
  const [declassifiedToastIds, setDeclassifiedToastIds] = useState<string[]>([]);

  const clearCoverTimers = () => {
    if (coverTimerRef.current !== null) {
      window.clearTimeout(coverTimerRef.current);
      coverTimerRef.current = null;
    }
    if (coverCrossTimerRef.current !== null) {
      window.clearTimeout(coverCrossTimerRef.current);
      coverCrossTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearCoverTimers();
  }, []);

  // Auto-publish own Passport to the live Envoy Directory (debounced) whenever identity/squad/showcase changes
  const showcaseIdForSync = save.profile.showcaseCourierId || save.activeSquad[0] || 'kael-vance';
  const showcaseProgForSync = save.roster[showcaseIdForSync];
  const publishSyncSignature = JSON.stringify({
    id: save.playerSerialId,
    callsign: save.profile.callsign,
    titleId: save.profile.titleId,
    homeWard: save.profile.homeWard,
    motto: save.profile.motto,
    coverMaterial: save.profile.coverMaterial,
    avatarId: save.profile.avatarId,
    pinnedStampIds: save.profile.pinnedStampIds,
    trim: save.passportTrim,
    squad: save.activeSquad,
    showcaseId: showcaseIdForSync,
    scLv: showcaseProgForSync?.level ?? 1,
    scEnd: showcaseProgForSync?.endorsement ?? 0,
    scGrade: showcaseProgForSync?.statGrade ?? 'B',
    scFoil: Boolean(showcaseProgForSync?.hasFoil && showcaseProgForSync?.useFoil),
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      publishOwnPassport(save).catch(() => {});
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publishSyncSignature]);

  const prefersReducedMotion = (): boolean =>
    save.settings.vfxIntensity === 'reduced' ||
    (typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const handleOpenPassportAnimated = () => {
    clearCoverTimers();
    soundFx.playBookCoverOpen(false);
    if (prefersReducedMotion()) {
      setCoverAnimPhase('closed');
      setCoverDissolving(false);
      setBookletEntering(false);
      setScreen('booklet');
      return;
    }
    setCoverDissolving(false);
    setCoverAnimPhase('opening');
    // At 540ms (just as 650ms 3D cover swing finishes), smoothly cross-dissolve into PassportBooklet (180ms)
    coverTimerRef.current = window.setTimeout(() => {
      coverTimerRef.current = null;
      setCoverDissolving(true);
      setBookletEntering(true);
      setScreen('booklet');
      coverCrossTimerRef.current = window.setTimeout(() => {
        coverCrossTimerRef.current = null;
        setCoverAnimPhase('closed');
        setCoverDissolving(false);
        setBookletEntering(false);
      }, 190);
    }, 540);
  };

  const handleClosePassportAnimated = () => {
    clearCoverTimers();
    soundFx.playBookCoverOpen(true);
    if (prefersReducedMotion()) {
      setBookletExiting(false);
      setCoverAnimPhase('closed');
      setScreen('cover');
      return;
    }
    setBookletExiting(true);
    coverCrossTimerRef.current = window.setTimeout(() => {
      coverCrossTimerRef.current = null;
      setBookletExiting(false);
      setCoverDissolving(false);
      setScreen('cover');
      setCoverAnimPhase('closing');
      coverTimerRef.current = window.setTimeout(() => {
        coverTimerRef.current = null;
        setCoverAnimPhase('closed');
      }, 600);
    }, 150);
  };

  const handleSkipCoverAnimation = () => {
    clearCoverTimers();
    setCoverDissolving(false);
    setBookletEntering(false);
    setBookletExiting(false);
    if (coverAnimPhase === 'opening') {
      setCoverAnimPhase('closed');
      setScreen('booklet');
    } else if (coverAnimPhase === 'closing') {
      setCoverAnimPhase('closed');
      setScreen('cover');
    }
  };

  // Silently restore an existing Consular Account session on boot without blocking initial render
  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession().then((res) => {
      if (cancelled) return;
      setAuthMode(res.mode);
      if (res.authenticated) {
        const hydrated = refreshDutyFreeShop({
          ...res.save,
          playerSerialId: res.user.passportSerialId,
        });
        skipNextCloudSyncRef.current = true;
        persistScopedSaveState(getAccountSaveKey(res.user.id), hydrated);
        setAuthUser(res.user);
        setSave(hydrated);
        setLastSyncedAt(res.syncedAt);
        setSyncStatus('synced');
        if (hydrated.prologueSeen) {
          setPrologueOpen(false);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync audio mixer settings & persist to the active isolated storage slot (Guest or Account)
  useEffect(() => {
    soundFx.applySettings(save.settings);
    persistScopedSaveState(activeScopeKey, save);
  }, [save, activeScopeKey]);

  // Debounced 600ms cloud sync whenever save changes while signed in
  useEffect(() => {
    if (!authUser) return;
    if (skipNextCloudSyncRef.current) {
      skipNextCloudSyncRef.current = false;
      return;
    }
    setSyncStatus('syncing');
    const timer = window.setTimeout(async () => {
      const res = await syncCloudSave(saveRef.current);
      if (res.ok) {
        setAuthMode(res.mode);
        setLastSyncedAt(res.syncedAt);
        setSyncStatus('synced');
      } else {
        setSyncStatus('error');
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [save, authUser]);

  useEffect(() => {
    if (declassifiedToastIds.length === 0) return;
    const t = window.setTimeout(() => setDeclassifiedToastIds([]), 5200);
    return () => window.clearTimeout(t);
  }, [declassifiedToastIds]);

  const notifyIfHiddenStampsUnlocked = (newlyUnlocked: string[]) => {
    const hiddenHits = newlyUnlocked.filter((id) => HIDDEN_STAMP_ID_SET.has(id));
    if (hiddenHits.length > 0) {
      soundFx.playUltimateFanfare();
      setDeclassifiedToastIds(hiddenHits);
    }
  };

  const commitSave = (updater: (prev: PlayerSaveState) => PlayerSaveState) => {
    setSave((prev) => updater(prev));
  };

  // ============================================================================
  // PROLOGUE, SETTINGS, WORLDS, MILEAGE, ARCHIVE, ROSTER & DAILY HANDLERS
  // ============================================================================

  const handleCompletePrologue = (chosenCallsign?: string) => {
    setPrologueOpen(false);
    commitSave((prev) => {
      let next = prev.prologueSeen ? prev : { ...prev, prologueSeen: true };
      if (chosenCallsign && chosenCallsign.trim().length > 0) {
        next = updateBearerProfile(next, { callsign: chosenCallsign.trim() });
      }
      return next;
    });
  };

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    commitSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleSetDescriptionMode = (mode: DescriptionMode) => {
    commitSave((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        descriptionMode: mode,
        tooltipMode: mode === 'brief' ? 'standard' : 'formulas',
      },
    }));
  };

  const handleOpenAuthModal = (tab: 'signin' | 'signup' = 'signin') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (
    result: Extract<AuthActionResult, { ok: true }>,
    mode: 'signin' | 'signup'
  ) => {
    // Persist outgoing slot cleanly; if Guest just claimed their serial on Sign Up, rotate the local
    // Guest slot to a fresh unclaimed serial so signing out later never triggers a 403 ownership clash.
    if (
      !authUser &&
      mode === 'signup' &&
      saveRef.current.playerSerialId.toUpperCase() === result.user.passportSerialId.toUpperCase()
    ) {
      const freshGuest = resetScopedSaveState(GUEST_SAVE_KEY);
      persistScopedSaveState(GUEST_SAVE_KEY, {
        ...freshGuest,
        prologueSeen: saveRef.current.prologueSeen,
      });
    } else {
      persistScopedSaveState(activeScopeKey, saveRef.current);
    }

    const hydrated = refreshDutyFreeShop({
      ...result.save,
      playerSerialId: result.user.passportSerialId,
    });
    const nextScope = getAccountSaveKey(result.user.id);
    persistScopedSaveState(nextScope, hydrated);

    // Clear any stale transient overlays/encounters from the previous account
    setTravelOverlay(null);
    setSocialEncounter(null);
    setDeclassifiedToastIds([]);
    setRun(null);
    if (screen === 'expedition' || screen === 'social_combat') {
      setScreen('booklet');
    }

    skipNextCloudSyncRef.current = true;
    setAuthUser(result.user);
    setAuthMode(result.mode);
    setSave(hydrated);
    setLastSyncedAt(result.syncedAt);
    setSyncStatus('synced');
    setAuthModalOpen(false);
    if (hydrated.prologueSeen) {
      setPrologueOpen(false);
    }
    publishOwnPassport(hydrated).catch(() => {});
  };

  const handleSyncNow = async () => {
    if (!authUser) return;
    setSyncStatus('syncing');
    const res = await syncCloudSave(saveRef.current);
    if (res.ok) {
      setAuthMode(res.mode);
      setLastSyncedAt(res.syncedAt);
      setSyncStatus('synced');
    } else {
      setSyncStatus('error');
    }
  };

  const handleSignOut = async () => {
    if (authUser) {
      // Flush final save to cloud & local account slot BEFORE revoking session token
      persistScopedSaveState(getAccountSaveKey(authUser.id), saveRef.current);
      await syncCloudSave(saveRef.current);
    }
    await signOutAccount();

    // Clear transient run/overlay state and restore the isolated Guest slot
    setTravelOverlay(null);
    setSocialEncounter(null);
    setDeclassifiedToastIds([]);
    setRun(null);
    if (screen === 'expedition' || screen === 'social_combat') {
      setScreen('booklet');
    }

    const guestRestored = refreshDutyFreeShop(loadScopedSaveState(GUEST_SAVE_KEY));
    setAuthUser(null);
    setSyncStatus('idle');
    setLastSyncedAt(null);
    setSave(guestRestored);
    setSettingsOpen(false);
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await changeAccountPassword(currentPassword, newPassword);
    if (res.ok) return { ok: true };
    return { ok: false, error: res.error };
  };

  const handleImportSave = (imported: PlayerSaveState) => {
    const bound = authUser
      ? { ...imported, playerSerialId: authUser.passportSerialId }
      : imported;
    setSave(bound);
    setRun(null);
    setTravelOverlay(null);
    setScreen('booklet');
  };

  const handleResetSave = () => {
    if (authUser) {
      const fresh = resetScopedSaveState(getAccountSaveKey(authUser.id), {
        preserveSerialId: authUser.passportSerialId,
        defaultCallsign: authUser.username,
      });
      setSave(fresh);
      setRun(null);
      setTravelOverlay(null);
      setScreen('booklet');
      syncCloudSave(fresh).then((res) => {
        if (res.ok) {
          setLastSyncedAt(res.syncedAt);
          setSyncStatus('synced');
        }
      });
      return;
    }
    const fresh = resetScopedSaveState(GUEST_SAVE_KEY);
    setSave(fresh);
    setRun(null);
    setTravelOverlay(null);
    setScreen('cover');
    setPrologueOpen(true);
  };

  const handleSelectWorld = (worldId: WorldId) => {
    commitSave((prev) => {
      if (!prev.unlockedWorlds.includes(worldId)) return prev;
      return { ...prev, currentWorldId: worldId };
    });
  };

  const handleSelectMode = (mode: GameMode) => {
    commitSave((prev) => ({ ...prev, selectedMode: mode }));
  };

  const handleTogglePact = (pactId: string) => {
    commitSave((prev) => toggleSelectedPact(prev, pactId));
  };

  const handleClaimQuest = (questId: string) => {
    commitSave((prev) => claimRestrictionQuest(prev, questId));
  };

  const handleSelectHazardTier = (tier: number) => {
    commitSave((prev) => ({
      ...prev,
      selectedHazardTier: Math.max(0, Math.min(prev.hazardTierUnlocked, tier)),
    }));
  };

  const handleSummon = (
    banner: SummonBannerType,
    count: 1 | 10,
    divisionFocus: DivisionFocus
  ): PullResultItem[] => {
    const res = performBannerSummon(save, banner, count, divisionFocus);
    if (res.results.length > 0) {
      let nextSave = res.save;
      for (const r of res.results) {
        if (r.kind === 'courier' && r.courierId) {
          const def = COURIER_MAP[r.courierId];
          if (def) {
            nextSave = recordCompendiumDiscovery(nextSave, 'traits', [def.innateTraitId]);
          }
        }
      }
      setSave(nextSave);
    }
    return res.results;
  };

  const handleToggleSquadMember = (courierId: string) => {
    commitSave((prev) => {
      if (!prev.roster[courierId]) return prev;
      const exists = prev.activeSquad.includes(courierId);
      if (exists) {
        if (prev.activeSquad.length <= 1) return prev;
        return {
          ...prev,
          activeSquad: prev.activeSquad.filter((id) => id !== courierId),
        };
      }
      if (prev.activeSquad.length >= 3) {
        return {
          ...prev,
          activeSquad: [...prev.activeSquad.slice(0, 2), courierId],
        };
      }
      return {
        ...prev,
        activeSquad: [...prev.activeSquad, courierId],
      };
    });
  };

  const handleUseManual = (courierId: string) => {
    commitSave((prev) => useFieldManual(prev, courierId));
  };

  const handleEquipSkill = (
    courierId: string,
    kind: 'tactical' | 'ultimate',
    idx: 0 | 1
  ) => {
    commitSave((prev) => {
      const entry = prev.roster[courierId];
      if (!entry) return prev;
      return {
        ...prev,
        roster: {
          ...prev.roster,
          [courierId]: {
            ...entry,
            equippedTacticalIdx: kind === 'tactical' ? idx : entry.equippedTacticalIdx,
            equippedUltIdx: kind === 'ultimate' ? idx : entry.equippedUltIdx,
          },
        },
      };
    });
  };

  const handleEquipCharter = (
    courierId: string,
    slotIdx: 0 | 1,
    charterId: string | null
  ) => {
    commitSave((prev) => equipCourierCharter(prev, courierId, slotIdx, charterId));
  };

  const handleUpdateCosmetic = (
    courierId: string,
    cosmetic: Partial<CourierCosmetic>
  ) => {
    commitSave((prev) => updateCourierCosmetic(prev, courierId, cosmetic));
  };

  const handleApplyStatAudit = (
    courierId: string,
    proposedStats: CourierBaseStats | null,
    proposedGrade: StatGrade | null,
    inkCost: number
  ) => {
    commitSave((prev) =>
      applyStatReAudit(prev, courierId, proposedStats, proposedGrade, inkCost)
    );
  };

  const handleRerollTraits = (
    courierId: string,
    lockSecondary: boolean,
    lockTertiary: boolean,
    inkCost: number
  ): TraitRarity => {
    const res = rerollCourierTraitsDetailed(
      save,
      courierId,
      lockSecondary,
      lockTertiary,
      inkCost
    );
    let nextSave = res.save;
    const entry = nextSave.roster[courierId];
    if (entry?.secondaryTraitId) {
      nextSave = recordCompendiumDiscovery(nextSave, 'traits', [entry.secondaryTraitId]);
    }
    if (entry?.tertiaryTraitId) {
      nextSave = recordCompendiumDiscovery(nextSave, 'traits', [entry.tertiaryTraitId]);
    }
    setSave(nextSave);
    return res.highestRarity;
  };

  const handleClaimCheckIn = () => {
    commitSave((prev) => claimDailyCheckIn(prev).save);
  };

  const handleClaimDirective = (directiveId: string) => {
    commitSave((prev) => claimDirective(prev, directiveId));
  };

  const handleClaimMileageTier = (tier: number) => {
    commitSave((prev) => claimMileageTier(prev, tier));
  };

  const handleEquipPassportTrim = (trim: PassportCoverTrim) => {
    commitSave((prev) => equipPassportTrim(prev, trim));
  };

  const handleClaimCompendiumEntry = (
    category: keyof CompendiumState,
    entryId: string
  ) => {
    const prefixMap: Record<string, string> = {
      enemies: 'enemy',
      seals: 'seal',
      traits: 'trait',
      reactions: 'reaction',
    };
    const prefix = prefixMap[category] ?? category;
    commitSave((prev) => claimCompendiumEntry(prev, `${prefix}:${entryId}`));
  };

  // ============================================================================
  // VISABOUND v7.0: PROFILE, ITINERARIES & DIPLOMATIC REGISTRY HANDLERS
  // ============================================================================

  const handleUpdateProfile = (patch: Partial<BearerProfile>) => {
    commitSave((prev) => {
      const updated = updateBearerProfile(prev, patch);
      const evalRes = evaluateVisaStamps(updated);
      notifyIfHiddenStampsUnlocked(evalRes.newlyUnlocked);
      return evalRes.save;
    });
  };

  const handleTogglePinStamp = (stampId: string) => {
    commitSave((prev) => {
      const current = prev.profile.pinnedStampIds ?? [];
      const nextPins = current.includes(stampId)
        ? current.filter((id) => id !== stampId)
        : current.length < 3
        ? [...current, stampId]
        : [...current.slice(1), stampId];
      return updateBearerProfile(prev, { pinnedStampIds: nextPins });
    });
  };

  const handleSaveItinerary = (itineraryId: string, name?: string) => {
    commitSave((prev) => {
      const idx = prev.itineraries.findIndex((it) => it.id === itineraryId);
      if (idx < 0) return prev;
      return saveTravelItinerary(prev, idx, name);
    });
  };

  const handleLoadItinerary = (itineraryId: string) => {
    commitSave((prev) => {
      const idx = prev.itineraries.findIndex((it) => it.id === itineraryId);
      if (idx < 0) return prev;
      return loadTravelItinerary(prev, idx);
    });
  };

  const handleRegisterEnvoy = (envoy: FellowEnvoy): { ok: boolean; error?: string } => {
    const res = registerFellowEnvoy(save, envoy);
    if (!res.ok) return { ok: false, error: res.error };
    const evalRes = evaluateVisaStamps(res.save);
    notifyIfHiddenStampsUnlocked(evalRes.newlyUnlocked);
    setSave(evalRes.save);
    return { ok: true };
  };

  const handleRemoveEnvoy = (envoyId: string) => {
    commitSave((prev) => removeFellowEnvoy(prev, envoyId));
  };

  const handleSelectEscort = (envoyId: string | null) => {
    commitSave((prev) => selectConsularEscort(prev, envoyId));
  };

  // ============================================================================
  // VISABOUND v8.0: DUTY-FREE EXCHANGE & ARCHIVAL FOIL HANDLERS
  // ============================================================================

  const handleToggleFoil = (courierId: string) => {
    commitSave((prev) => toggleCourierFoil(prev, courierId));
  };

  const handleCraftFoil = (courierId: string): { ok: boolean; error?: string } => {
    const res = craftCourierFoil(save, courierId);
    if (res.ok) {
      setSave(res.save);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  const handleSetFoilBioPhoto = (courierId: string) => {
    commitSave((prev) => {
      if (!prev.roster[courierId]?.hasFoil) return prev;
      return updateBearerProfile(prev, { avatarId: `foil:${courierId}` });
    });
  };

  const handleBuyDutyFreeSupply = (supplyId: string): { ok: boolean; error?: string } => {
    const res = buyDutyFreeSupply(save, supplyId);
    if (res.ok) {
      setSave(res.save);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  const handleBuyDutyFreeRequisition = (offerId: string): { ok: boolean; error?: string } => {
    const res = buyDutyFreeRequisition(save, offerId);
    if (res.ok) {
      setSave(res.save);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  const handleRestockDutyFree = (): { ok: boolean; error?: string } => {
    const res = restockDutyFreeRequisition(save);
    if (res.ok) {
      setSave(res.save);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  const handleBuyDutyFreeAtelier = (itemId: string): { ok: boolean; error?: string } => {
    const res = buyDutyFreeAtelierItem(save, itemId);
    if (res.ok) {
      setSave(res.save);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  const handleExchangeAllPostcards = (): { marks: number; ink: number; exchangedCount: number } => {
    const today = getTodayDateStr();
    const recipients = save.fellowEnvoys.filter((e) => e.lastPostcardSentDate !== today);
    const res = exchangeAllPostcards(save, today);
    if (res.exchangedCount > 0) {
      const evalRes = evaluateVisaStamps(res.save);
      notifyIfHiddenStampsUnlocked(evalRes.newlyUnlocked);
      setSave(evalRes.save);
      for (const r of recipients) {
        if (r.passportCode && !r.passportCode.includes(' ')) {
          sendDirectoryPostcard(save.playerSerialId, r.passportCode).catch(() => {});
        }
      }
    }
    return {
      marks: res.marksEarned,
      ink: res.inkEarned,
      exchangedCount: res.exchangedCount,
    };
  };

  const handleLaunchCalibrationDuel = (envoyId: string | null) => {
    const envoy = envoyId ? save.fellowEnvoys.find((e) => e.id === envoyId) ?? null : null;
    if (envoyId && !envoy) return;
    const dummyRun = startRun(save, 0, 'standard', undefined, { worldId: save.currentWorldId });
    const combat = createCalibrationDuelCombat(save, envoy);
    setSocialEncounter({
      kind: 'duel',
      envoyId: envoy ? envoy.id : 'self-mirror',
      envoyName: envoy ? envoy.callsign : `${save.profile.callsign} (Mirror)`,
      combat,
      dummyRun,
      resultSummary: null,
    });
    setScreen('social_combat');
  };

  const handleLaunchJointRaid = (envoyId: string | null) => {
    const envoy = envoyId ? save.fellowEnvoys.find((e) => e.id === envoyId) ?? null : null;
    if (envoyId && !envoy) return;
    const dummyRun = startRun(save, 0, 'standard', undefined, { worldId: save.currentWorldId });
    const combat = createJointRaidCombat(save, envoy);
    setSocialEncounter({
      kind: 'raid',
      envoyId: envoy ? envoy.id : 'solo-dispatch',
      envoyName: envoy ? envoy.callsign : 'Solo Dispatch',
      combat,
      dummyRun,
      resultSummary: null,
    });
    setScreen('social_combat');
  };

  const handleClaimRaidChest = (chestId: string) => {
    commitSave((prev) => {
      const next = claimJointRaidChest(prev, chestId);
      const evalRes = evaluateVisaStamps(next);
      notifyIfHiddenStampsUnlocked(evalRes.newlyUnlocked);
      return evalRes.save;
    });
  };

  const settleSocialCombatIfEnded = (enc: SocialEncounterState, nextCombat: CombatState) => {
    const isRaidTimeUp =
      enc.kind === 'raid' && nextCombat.turn > (nextCombat.raidTurnLimit ?? 6);
    const finished =
      nextCombat.phase === 'victory' || nextCombat.phase === 'defeat' || isRaidTimeUp;

    if (!finished) {
      setSocialEncounter({ ...enc, combat: nextCombat });
      return;
    }

    if (enc.kind === 'duel') {
      const won = nextCombat.phase === 'victory';
      const res = completeCalibrationDuel(save, enc.envoyId, won);
      setSave(res.save);
      notifyIfHiddenStampsUnlocked(res.newlyUnlockedStamps);
      setSocialEncounter({
        ...enc,
        combat: nextCombat,
        resultSummary: {
          won,
          marksEarned: res.marksEarned,
          newlyUnlockedStamps: res.newlyUnlockedStamps,
        },
      });
      return;
    }

    const playerDamage = nextCombat.raidDamageDealt ?? 0;
    const res = recordJointRaidDispatch(save, enc.envoyId, playerDamage);
    setSave(res.save);
    notifyIfHiddenStampsUnlocked(res.newlyUnlockedStamps);
    setSocialEncounter({
      ...enc,
      combat: nextCombat,
      resultSummary: {
        won: true,
        marksEarned: 35,
        playerDamage,
        partnerDamage: res.partnerDamage,
        combinedDamage: res.combinedDamage,
        newlyUnlockedStamps: res.newlyUnlockedStamps,
      },
    });
  };

  // ============================================================================
  // EXPEDITION LIFECYCLE, 2-ACT SCANNER-TO-PLANE FLIGHT & NODE HANDLERS
  // ============================================================================

  const handleDepartRun = (
    mode: GameMode,
    worldId?: WorldId,
    questId?: string | null
  ) => {
    const targetWorld: WorldId =
      worldId && save.unlockedWorlds.includes(worldId) ? worldId : save.currentWorldId;
    const activePactIds =
      mode === 'pact_trial'
        ? save.selectedPactIds.length > 0
          ? save.selectedPactIds
          : ['pact-iron-toll']
        : save.selectedPactIds;

    const hazardTier =
      mode === 'standard' || mode === 'pact_trial' ? save.selectedHazardTier : 0;

    const newRun = startRun(save, hazardTier, mode, undefined, {
      worldId: targetWorld,
      activePactIds,
      activeQuestId: questId ?? null,
    });

    const leaderCourierId = save.activeSquad[0] ?? 'kael-vance';

    commitSave((prev) => ({
      ...prev,
      runsAttempted: prev.runsAttempted + 1,
      currentWorldId: targetWorld,
      selectedMode: mode,
      bonusStartingScoutFlares: 0,
    }));

    setRun(newRun);
    setTravelOverlay({
      worldId: targetWorld,
      leaderCourierId,
      onDone: () => {
        setTravelOverlay(null);
        setScreen('expedition');
      },
    });
  };

  const handlePickDraftCourier = (courierId: string) => {
    if (!run) return;
    setRun(pickDraftCourier(run, save, courierId));
  };

  const finalizeRun = (currentRun: RunState, outcome: 'victory' | 'defeat') => {
    const mileageEarned = calculateRunMileageXp({ ...currentRun, outcome });
    const runBondXp = outcome === 'victory' ? 45 : 20;
    const squadIds = getRunSquadIds(currentRun, save);

    const finishedRun: RunState = {
      ...currentRun,
      outcome,
      status: 'audit',
      combat: null,
      mileageXpEarned: mileageEarned,
      bondXpEarned: (currentRun.bondXpEarned ?? 0) + runBondXp,
    };

    const hasEscortBonus = Boolean(finishedRun.escortEnvoyId);
    const escortMarks = hasEscortBonus ? 25 : 0;
    const escortInk = hasEscortBonus ? 2 : 0;

    let nextSave: PlayerSaveState = {
      ...save,
      mileageXp: (save.mileageXp ?? 0) + mileageEarned,
      mintMarks:
        save.mintMarks +
        finishedRun.mintMarksEarned +
        escortMarks +
        (outcome === 'victory' && finishedRun.mode === 'daily_contract' ? 120 : 0),
      fieldManuals: save.fieldManuals + finishedRun.manualsEarned,
      auditInk:
        save.auditInk +
        finishedRun.inkEarned +
        escortInk +
        (outcome === 'victory' && finishedRun.mode === 'daily_contract' ? 30 : 0),
      lifetimeAetherSpent: save.lifetimeAetherSpent + finishedRun.aetherSpent,
      thermalShocksTriggered: save.thermalShocksTriggered + finishedRun.thermalShocks,
      customsDraftsCompleted: save.customsDraftsCompleted + finishedRun.customsDrafts,
      guardsBreachedTotal: save.guardsBreachedTotal + finishedRun.guardsBreached,
      collisionKillsTotal: save.collisionKillsTotal + finishedRun.collisionKills,
      virtuesAwakenedTotal: save.virtuesAwakenedTotal + finishedRun.virtuesAwakened,
      fateSixesRolledTotal: save.fateSixesRolledTotal + finishedRun.fateSixesRolled,
      escortRunsCompleted:
        (save.escortRunsCompleted ?? 0) + (hasEscortBonus ? 1 : 0),
      bestEndlessDistrict:
        finishedRun.mode === 'endless'
          ? Math.max(save.bestEndlessDistrict, finishedRun.ward)
          : save.bestEndlessDistrict,
      dailyCheckIn:
        outcome === 'victory' && finishedRun.mode === 'daily_contract'
          ? { ...save.dailyCheckIn, dailyContractCompletedDate: getTodayDateStr() }
          : save.dailyCheckIn,
    };

    // Grant Field Bond XP to participating squad Couriers
    nextSave = addCourierBondXp(nextSave, squadIds, runBondXp);

    // Update Active Transit Directives progress
    nextSave = applyDirectiveProgress(nextSave, {
      guardsBreached: finishedRun.guardsBreached,
      scripSpent: finishedRun.scripSpentThisRun,
      collisionKills: finishedRun.collisionKills,
      thermalShocks: finishedRun.thermalShocks,
      enemiesDefeated: finishedRun.enemiesDefeated,
      fateSixes: finishedRun.fateSixesRolled,
    });

    if (outcome === 'victory') {
      nextSave.bestWardCleared = Math.max(
        nextSave.bestWardCleared,
        Math.min(5, finishedRun.ward)
      );
      if (finishedRun.ward >= 3 || finishedRun.mode === 'boss_rush') {
        nextSave.endlessUnlocked = true;
        nextSave.hazardTierUnlocked = Math.min(
          5,
          Math.max(nextSave.hazardTierUnlocked, finishedRun.hazardTier + 1)
        );
      }
    }

    const missionEval = evaluateWorldClearanceMissions(nextSave, finishedRun, outcome);
    nextSave = missionEval.save;
    const newlyUnlockedWorldId = missionEval.newlyUnlockedWorldId;

    const questEval = evaluateRestrictionQuests(nextSave, finishedRun, outcome === 'victory');
    nextSave = questEval.save;

    const stampEval = evaluateVisaStamps(nextSave, finishedRun);
    notifyIfHiddenStampsUnlocked(stampEval.newlyUnlocked);
    setSave(stampEval.save);
    setRun({
      ...finishedRun,
      newlyUnlockedStampIds: stampEval.newlyUnlocked,
      newlyCompletedQuestIds: questEval.newlyCompletedQuestIds,
      newlyCompletedWorldMissions: missionEval.newlyCompletedWorldMissions,
      newlyUnlockedWorldId,
    });
  };

  const markCurrentNodeCleared = (currentRun: RunState): RunState => {
    const cid = currentRun.currentNodeId;
    const clearedNode = currentRun.nodes.find((n) => n.id === cid);
    const isAnomalyOrShrine =
      clearedNode?.type === 'anomaly' || clearedNode?.type === 'shrine';
    return {
      ...currentRun,
      nodes: currentRun.nodes.map((n) => (n.id === cid ? { ...n, cleared: true } : n)),
      lastClearedNodeId: cid ?? currentRun.lastClearedNodeId,
      currentNodeId: null,
      status: 'map',
      activeShop: null,
      activeAnomaly: null,
      anomaliesOrShrinesCleared:
        currentRun.anomaliesOrShrinesCleared + (isAnomalyOrShrine ? 1 : 0),
    };
  };

  const handleUseScoutFlare = () => {
    setRun((prev) => (prev ? useScoutFlare(prev) : prev));
  };

  const handleDismissTouchdown = () => {
    setRun((prev) => (prev ? { ...prev, touchdownBannerSeen: true } : prev));
  };

  const handleDismissTurn1Coach = () => {
    commitSave((prev) => ({ ...prev, turn1CoachDismissed: true }));
  };

  const handleSelectNode = (nodeId: string) => {
    if (!run) return;
    const node = run.nodes.find((n) => n.id === nodeId);
    if (!node) return;

    if (node.type === 'skirmish' || node.type === 'elite' || node.type === 'boss') {
      const combat = createCombatEncounter(save, run, node.type);
      // Record encountered enemy archetypes into Realm Archive Compendium
      commitSave((prev) =>
        recordCompendiumDiscovery(
          prev,
          'enemies',
          combat.enemies.map((en) => en.archetypeId)
        )
      );
      setRun({
        ...run,
        currentNodeId: node.id,
        status: 'combat',
        combat,
      });
    } else if (node.type === 'shop') {
      setRun({
        ...run,
        currentNodeId: node.id,
        status: 'shop',
        activeShop: createShopInventory(run),
      });
    } else if (node.type === 'customs') {
      setRun({
        ...run,
        currentNodeId: node.id,
        status: 'customs',
        pendingSealChoices: rollSealChoices(run.seals, 3, true),
      });
    } else if (node.type === 'sanctuary') {
      setRun({
        ...run,
        currentNodeId: node.id,
        status: 'sanctuary',
      });
    } else if (node.type === 'shrine') {
      setRun({
        ...run,
        currentNodeId: node.id,
        status: 'shrine',
      });
    } else if (node.type === 'anomaly') {
      setRun({
        ...run,
        currentNodeId: node.id,
        status: 'anomaly',
        activeAnomaly: pickRandomAnomaly(),
      });
    }
  };

  // ============================================================================
  // COMBAT HANDLERS (ACTIONS, RELAY, BRACE & SHIFT) & POST-COMBAT RESOLUTION
  // ============================================================================

  const playCombatAudio = (prev: CombatState, next: CombatState) => {
    if (
      next.thermalShocksThisCombat > prev.thermalShocksThisCombat ||
      next.reactionsTriggeredThisCombat > prev.reactionsTriggeredThisCombat
    ) {
      soundFx.playThermalShock();
      return;
    }
    if (next.guardsBreachedThisCombat > prev.guardsBreachedThisCombat) {
      soundFx.playGuardBreach();
      return;
    }
    if (next.lastFateRoll && next.lastFateRoll.id !== prev.lastFateRoll?.id) {
      soundFx.playFateDie();
      return;
    }
    if (next.lastVfx.some((v) => v.vfxType === 'counter_parry' || v.vfxType === 'enemy_riposte')) {
      soundFx.playCounterClash();
    }
    const vfx = next.lastVfx[0];
    if (!vfx) {
      if (next.lastPopups.length > 0) {
        soundFx.playHit(false);
      }
      return;
    }
    if (vfx.isUltimate || vfx.vfxType === 'relay_strike') {
      soundFx.playUltimateFanfare();
    } else if (vfx.vfxType === 'boss_phase') {
      soundFx.playBossPhase();
    } else if (vfx.vfxType === 'counter_parry' || vfx.vfxType === 'enemy_riposte') {
      // Counter clash chime already played above
    } else if (vfx.vfxType.startsWith('cinder')) {
      soundFx.playCinder(vfx.vfxType === 'cinder_aoe');
    } else if (vfx.vfxType.startsWith('frost')) {
      soundFx.playFrost(vfx.vfxType === 'frost_aoe');
    } else if (vfx.vfxType.startsWith('chrono') || vfx.vfxType.startsWith('verdant')) {
      soundFx.playChrono(vfx.vfxType.endsWith('_aoe'));
    } else if (vfx.vfxType === 'warden_heal' || vfx.vfxType === 'vanguard_aegis') {
      soundFx.playSupport();
    } else {
      soundFx.playHit(false);
    }
  };

  const applyPostCombatTransition = (updatedCombat: CombatState, activeRun: RunState) => {
    // Log newly triggered Elemental Reactions into Compendium
    const triggeredReactions = updatedCombat.lastVfx
      .map((v) => v.vfxType)
      .filter(
        (t): t is 'thermal_shock' | 'wildfire_detonation' | 'permafrost_root' | 'temporal_echo' =>
          t === 'thermal_shock' ||
          t === 'wildfire_detonation' ||
          t === 'permafrost_root' ||
          t === 'temporal_echo'
      );
    if (triggeredReactions.length > 0) {
      commitSave((prev) => recordCompendiumDiscovery(prev, 'reactions', triggeredReactions));
    }

    const nextSquadHp = { ...activeRun.squadHp };
    for (const c of updatedCombat.couriers) {
      nextSquadHp[c.courierId] = {
        hp: c.alive ? c.hp : 0,
        maxHp: c.maxHp,
        ultGauge: c.alive ? c.ultGauge : 0,
        auditStress: c.auditStress,
      };
    }

    const newCollisionHits = updatedCombat.lastVfx.filter(
      (v) => v.vfxType === 'collision_impact'
    ).length;
    const hitMaxStress =
      activeRun.maxStressHitThisRun ||
      updatedCombat.couriers.some((c) => c.auditStress >= 100);

    // Track per-courier damage totals & biggest single hit for Run-End Highlight Reel
    const nextDamageTotals = { ...(activeRun.courierDamageTotals ?? {}) };
    let nextBiggestHit = activeRun.biggestHitThisRun ?? 0;
    const primarySource = updatedCombat.lastVfx[0]?.sourceId;
    if (primarySource && updatedCombat.couriers.some((c) => c.courierId === primarySource)) {
      for (const pop of updatedCombat.lastPopups) {
        if (pop.tone === 'damage' || pop.tone === 'crit' || pop.tone === 'thermal') {
          const parsed = parseInt(pop.text.replace(/[^0-9]/g, ''), 10);
          if (!Number.isNaN(parsed) && parsed > 0) {
            nextDamageTotals[primarySource] = (nextDamageTotals[primarySource] ?? 0) + parsed;
            if (parsed > nextBiggestHit) nextBiggestHit = parsed;
          }
        }
      }
    }

    const mergedReactions = Array.from(
      new Set<ElementalReactionId>([
        ...(activeRun.reactionsTypesThisRun ?? []),
        ...triggeredReactions,
      ])
    );
    const totalCurrentShield = updatedCombat.couriers.reduce(
      (sum, c) => sum + (c.alive ? c.shield : 0),
      0
    );
    const nextShieldPeak = Math.max(activeRun.shieldBlockedPeakThisRun ?? 0, totalCurrentShield);
    const isCombatEnded = updatedCombat.phase === 'victory' || updatedCombat.phase === 'defeat';

    const baseUpdated: RunState = {
      ...activeRun,
      squadHp: nextSquadHp,
      aetherSpent: isCombatEnded
        ? activeRun.aetherSpent + updatedCombat.aetherSpentThisCombat
        : activeRun.aetherSpent,
      thermalShocks: isCombatEnded
        ? activeRun.thermalShocks + updatedCombat.thermalShocksThisCombat
        : activeRun.thermalShocks,
      reactionsTriggered: isCombatEnded
        ? (activeRun.reactionsTriggered ?? 0) + updatedCombat.reactionsTriggeredThisCombat
        : activeRun.reactionsTriggered ?? 0,
      reactionsTypesThisRun: mergedReactions,
      relayStrikesTriggered: isCombatEnded
        ? (activeRun.relayStrikesTriggered ?? 0) + updatedCombat.relayStrikesThisCombat
        : activeRun.relayStrikesTriggered ?? 0,
      guardsBreached: isCombatEnded
        ? activeRun.guardsBreached + updatedCombat.guardsBreachedThisCombat
        : activeRun.guardsBreached,
      collisionKills: isCombatEnded
        ? activeRun.collisionKills + updatedCombat.collisionKillsThisCombat
        : activeRun.collisionKills,
      hazardOrCollisionKillsThisRun: isCombatEnded
        ? (activeRun.hazardOrCollisionKillsThisRun ?? 0) +
          updatedCombat.collisionKillsThisCombat
        : activeRun.hazardOrCollisionKillsThisRun ?? 0,
      shieldBlockedPeakThisRun: nextShieldPeak,
      doubleSixInOneCombatThisRun:
        Boolean(activeRun.doubleSixInOneCombatThisRun) ||
        updatedCombat.fateSixesThisCombat >= 2,
      collisionHitsThisRun: activeRun.collisionHitsThisRun + newCollisionHits,
      maxStressHitThisRun: hitMaxStress,
      virtuesAwakened: isCombatEnded
        ? activeRun.virtuesAwakened + updatedCombat.virtuesThisCombat
        : activeRun.virtuesAwakened,
      fateSixesRolled: isCombatEnded
        ? activeRun.fateSixesRolled + updatedCombat.fateSixesThisCombat
        : activeRun.fateSixesRolled,
      enemiesDefeated: isCombatEnded
        ? activeRun.enemiesDefeated +
          updatedCombat.enemies.filter((e) => !e.alive && !e.fled).length
        : activeRun.enemiesDefeated,
      courierDamageTotals: nextDamageTotals,
      biggestHitThisRun: nextBiggestHit,
      combat: updatedCombat,
    };

    if (updatedCombat.phase === 'defeat') {
      finalizeRun(baseUpdated, 'defeat');
      return;
    }

    if (updatedCombat.phase === 'victory') {
      const rew = computeCombatRewards(baseUpdated, updatedCombat);
      const isBoss = updatedCombat.encounterType === 'boss';
      const allStanding = updatedCombat.couriers.every((c) => c.alive);
      const lowHpSurvivors = updatedCombat.couriers.filter((c) => c.alive);
      const isLowHpBossWin =
        isBoss &&
        lowHpSurvivors.length > 0 &&
        lowHpSurvivors.every((c) => c.hp / Math.max(1, c.maxHp) < 0.25);

      const squadIds = getRunSquadIds(baseUpdated, save);
      const xpRes = grantCourierXp(save, squadIds, rew.xp);
      let nextSave = xpRes.save;
      if (isBoss) {
        nextSave = {
          ...nextSave,
          bestWardCleared: Math.max(nextSave.bestWardCleared, Math.min(5, baseUpdated.ward)),
        };
      }
      setSave(nextSave);

      const worldBossArchId = WORLD_MAP[baseUpdated.worldId]?.bossArchetypeId;
      const defeatedSovereign =
        isBoss &&
        (updatedCombat.enemies.some((e) => e.archetypeId === worldBossArchId) ||
          baseUpdated.ward >= 3 ||
          baseUpdated.mode === 'boss_rush');

      const rewardedRun: RunState = {
        ...baseUpdated,
        runScrip: baseUpdated.runScrip + rew.scrip,
        mintMarksEarned: baseUpdated.mintMarksEarned + rew.marks,
        manualsEarned: baseUpdated.manualsEarned + rew.manuals,
        inkEarned: baseUpdated.inkEarned + rew.ink,
        xpEarnedThisRun: baseUpdated.xpEarnedThisRun + rew.xp,
        lastCombatScripEarned: rew.scrip,
        lastCombatMarksEarned: rew.marks,
        lastCombatXpEarned: rew.xp,
        lastCombatInkEarned: rew.ink,
        encountersClearedThisRun: baseUpdated.encountersClearedThisRun + 1,
        elitesDefeatedThisRun:
          baseUpdated.elitesDefeatedThisRun +
          (updatedCombat.encounterType === 'elite' ? 1 : 0),
        sovereignBossDefeatedThisRun:
          baseUpdated.sovereignBossDefeatedThisRun || defeatedSovereign,
        bossClearedWithoutLoss:
          baseUpdated.bossClearedWithoutLoss || (isBoss && allStanding),
        lowHpBossWinThisRun:
          Boolean(baseUpdated.lowHpBossWinThisRun) || isLowHpBossWin,
      };

      if (isBoss) {
        if (rewardedRun.mode === 'boss_rush') {
          finalizeRun({ ...rewardedRun, bossRushStage: 4 }, 'victory');
          return;
        }
        if (rewardedRun.mode === 'endless') {
          if (rewardedRun.ward >= 3) {
            finalizeRun(rewardedRun, 'victory');
            return;
          }
          setRun(advanceToNextWard(rewardedRun));
          return;
        }
        if (rewardedRun.ward >= 3) {
          finalizeRun(rewardedRun, 'victory');
          return;
        }
        setRun(advanceToNextWard(rewardedRun));
        return;
      }

      setRun({
        ...rewardedRun,
        status: 'reward',
        combat: null,
        pendingSealChoices: rollSealChoices(rewardedRun.seals, 3, true),
      });
      return;
    }

    setRun(baseUpdated);
  };

  const handleCombatAction = (actionType: 'basic' | 'tactical' | 'ultimate') => {
    if (!run || !run.combat) return;
    const prev = run.combat;
    const next = executeCourierAction(
      prev,
      run,
      prev.selectedCourierId,
      actionType,
      prev.selectedEnemyId
    );
    if (next === prev) return;
    playCombatAudio(prev, next);
    applyPostCombatTransition(next, run);
  };

  const handleRelayStrike = (courierId: string) => {
    if (!run || !run.combat) return;
    const prev = run.combat;
    const next = executeRelayStrike(prev, run, courierId);
    if (next === prev) return;
    playCombatAudio(prev, next);
    applyPostCombatTransition(next, run);
  };

  const handleDismissRelay = () => {
    if (!run || !run.combat) return;
    const next = dismissPendingRelay(run.combat, run);
    applyPostCombatTransition(next, run);
  };

  const handleBraceAndShift = (swapTargetCourierId?: string) => {
    if (!run || !run.combat) return;
    const prev = run.combat;
    const next = executeBraceAndShift(
      prev,
      run,
      prev.selectedCourierId,
      swapTargetCourierId
    );
    if (next === prev) return;
    playCombatAudio(prev, next);
    applyPostCombatTransition(next, run);
  };

  const handleUseConsumable = (index: number) => {
    if (!run || !run.combat) return;
    const res = useCombatConsumable(run.combat, run, index);
    const trackedRun: RunState = {
      ...res.run,
      consumablesUsedThisRun: (res.run.consumablesUsedThisRun ?? 0) + 1,
    };
    applyPostCombatTransition(res.combat, trackedRun);
  };

  const handleEscortAssist = () => {
    if (!run || !run.combat) return;
    const prev = run.combat;
    const next = executeEscortAssistStrike(prev);
    if (next === prev) return;
    playCombatAudio(prev, next);
    applyPostCombatTransition(next, run);
  };

  const handleEscortSwap = (downedCourierId: string) => {
    if (!run || !run.combat) return;
    const prev = run.combat;
    const next = swapEscortForDownedCourier(prev, downedCourierId);
    if (next === prev) return;
    applyPostCombatTransition(next, run);
  };

  const handleEndPlayerTurn = () => {
    if (!run || !run.combat || run.combat.phase !== 'player') return;
    const next = endPlayerTurn(run.combat);
    applyPostCombatTransition(next, run);
  };

  const handleSkipEnemyTurn = () => {
    if (!run || !run.combat) return;
    if (run.combat.phase !== 'enemy_pending' && run.combat.phase !== 'enemy_resolving') return;
    const prev = run.combat;
    const next = resolveEnemyTurn(prev, run);
    playCombatAudio(prev, next);
    applyPostCombatTransition(next, run);
  };

  // v8.1 Choreographed Stepped Enemy Turn Orchestration (Expedition Combat)
  useEffect(() => {
    if (!run || run.status !== 'combat' || !run.combat) return;
    const c = run.combat;
    if (c.phase !== 'enemy_pending' && c.phase !== 'enemy_resolving') return;

    const div = combatSpeed;
    let delayMs = Math.round(380 / div);
    if (c.phase === 'enemy_resolving') {
      if (c.enemyTurnStep?.stage === 'enemy_action' && c.enemyTurnStep.nextEnemyIndex === 0) {
        delayMs = Math.round(260 / div);
      } else {
        const counterPause = c.enemyTurnStep?.lastStepTriggeredCounter ? Math.round(220 / div) : 0;
        delayMs = Math.round(380 / div) + counterPause;
      }
    }

    const timer = window.setTimeout(() => {
      const next = resolveNextEnemyStep(c, run);
      playCombatAudio(c, next);
      applyPostCombatTransition(next, run);
    }, delayMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.combat, run?.status, combatSpeed]);

  // v8.1 Choreographed Stepped Enemy Turn Orchestration (Social Calibration Duel & Joint Raid)
  useEffect(() => {
    if (screen !== 'social_combat' || !socialEncounter || socialEncounter.resultSummary) return;
    const c = socialEncounter.combat;
    if (c.phase !== 'enemy_pending' && c.phase !== 'enemy_resolving') return;

    const div = combatSpeed;
    let delayMs = Math.round(380 / div);
    if (c.phase === 'enemy_resolving') {
      if (c.enemyTurnStep?.stage === 'enemy_action' && c.enemyTurnStep.nextEnemyIndex === 0) {
        delayMs = Math.round(260 / div);
      } else {
        const counterPause = c.enemyTurnStep?.lastStepTriggeredCounter ? Math.round(220 / div) : 0;
        delayMs = Math.round(380 / div) + counterPause;
      }
    }

    const timer = window.setTimeout(() => {
      const next = resolveNextEnemyStep(c, socialEncounter.dummyRun);
      playCombatAudio(c, next);
      settleSocialCombatIfEnded(socialEncounter, next);
    }, delayMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, socialEncounter, combatSpeed]);

  const handleSynthesizeSeals = (indexA: number, indexB: number) => {
    if (!run) return;
    const res = synthesizeRunSeals(run, save, indexA, indexB);
    if (!res.ok) return;
    setRun(res.run);
  };

  // ============================================================================
  // REWARD, CUSTOMS, SHOP, SANCTUARY, SHRINE & ANOMALY HANDLERS
  // ============================================================================

  const handleChooseSealAndClearNode = (seal: WardSealDef, isCustoms = false) => {
    if (!run) return;
    let nextRun = addWardSealToRun(run, save, seal);
    commitSave((prev) => {
      let next = recordCompendiumDiscovery(prev, 'seals', [seal.id]);
      if (seal.isCursed) {
        next = { ...next, contrabandCollectedTotal: next.contrabandCollectedTotal + 1 };
      }
      return next;
    });
    if (isCustoms) {
      nextRun = { ...nextRun, customsDrafts: nextRun.customsDrafts + 1 };
    }
    setRun(markCurrentNodeCleared(nextRun));
  };

  const handleSkipRewardSeal = () => {
    if (!run) return;
    setRun(
      markCurrentNodeCleared({
        ...run,
        runScrip: run.runScrip + 15,
        inkEarned: run.inkEarned + 8,
      })
    );
  };

  const handleBuyShopSeal = (idx: number) => {
    if (!run || !run.activeShop) return;
    const offer = run.activeShop.seals[idx];
    if (!offer || offer.purchased || run.runScrip < offer.price) return;

    let nextRun = addWardSealToRun(run, save, offer.seal);
    commitSave((prev) => {
      let next = recordCompendiumDiscovery(prev, 'seals', [offer.seal.id]);
      if (offer.seal.isCursed) {
        next = { ...next, contrabandCollectedTotal: next.contrabandCollectedTotal + 1 };
      }
      return next;
    });
    nextRun = {
      ...nextRun,
      runScrip: nextRun.runScrip - offer.price,
      scripSpentThisRun: nextRun.scripSpentThisRun + offer.price,
      shopPurchasesCount: nextRun.shopPurchasesCount + 1,
      activeShop: {
        ...run.activeShop,
        seals: run.activeShop.seals.map((s, i) =>
          i === idx ? { ...s, purchased: true } : s
        ),
      },
    };
    setRun(nextRun);
  };

  const handleBuyShopConsumable = (idx: number) => {
    if (!run || !run.activeShop) return;
    const offer = run.activeShop.consumables[idx];
    if (
      !offer ||
      offer.purchased ||
      run.consumables.length >= 3 ||
      run.runScrip < offer.price
    ) {
      return;
    }
    setRun({
      ...run,
      runScrip: run.runScrip - offer.price,
      scripSpentThisRun: run.scripSpentThisRun + offer.price,
      shopPurchasesCount: run.shopPurchasesCount + 1,
      consumables: [...run.consumables, offer.consumable],
      activeShop: {
        ...run.activeShop,
        consumables: run.activeShop.consumables.map((c, i) =>
          i === idx ? { ...c, purchased: true } : c
        ),
      },
    });
  };

  const handleBuyShopScoutFlare = () => {
    if (!run || !run.activeShop?.scoutFlareOffer) return;
    const offer = run.activeShop.scoutFlareOffer;
    if (offer.purchased || run.runScrip < offer.price) return;
    setRun({
      ...run,
      runScrip: run.runScrip - offer.price,
      scripSpentThisRun: run.scripSpentThisRun + offer.price,
      shopPurchasesCount: run.shopPurchasesCount + 1,
      scoutFlares: run.scoutFlares + 1,
      activeShop: {
        ...run.activeShop,
        scoutFlareOffer: { ...offer, purchased: true },
      },
    });
  };

  const handleRerollShop = () => {
    if (!run || !run.activeShop) return;
    const cost = 20 + run.activeShop.rerollCount * 10;
    if (run.runScrip < cost) return;
    const fresh = createShopInventory(run);
    setRun({
      ...run,
      runScrip: run.runScrip - cost,
      scripSpentThisRun: run.scripSpentThisRun + cost,
      activeShop: {
        ...fresh,
        rerollCount: run.activeShop.rerollCount + 1,
        healUsed: run.activeShop.healUsed,
        reviveUsed: run.activeShop.reviveUsed,
        trainingUsed: run.activeShop.trainingUsed,
        stressCureUsed: run.activeShop.stressCureUsed,
      },
    });
  };

  const handleShopHeal = () => {
    if (!run || !run.activeShop || run.activeShop.healUsed || run.runScrip < 25) return;
    const nextHp = { ...run.squadHp };
    for (const [cid, st] of Object.entries(nextHp)) {
      if (st.hp > 0) {
        nextHp[cid] = {
          ...st,
          hp: Math.min(st.maxHp, st.hp + Math.round(st.maxHp * 0.35)),
        };
      }
    }
    setRun({
      ...run,
      runScrip: run.runScrip - 25,
      scripSpentThisRun: run.scripSpentThisRun + 25,
      shopPurchasesCount: run.shopPurchasesCount + 1,
      squadHp: nextHp,
      activeShop: { ...run.activeShop, healUsed: true },
    });
  };

  const handleShopRevive = () => {
    if (!run || !run.activeShop || run.activeShop.reviveUsed || run.runScrip < 35) return;
    const nextHp = { ...run.squadHp };
    let revivedAny = false;
    for (const [cid, st] of Object.entries(nextHp)) {
      if (st.hp <= 0) {
        nextHp[cid] = { ...st, hp: Math.round(st.maxHp * 0.55) };
        revivedAny = true;
      }
    }
    if (!revivedAny) return;
    setRun({
      ...run,
      runScrip: run.runScrip - 35,
      scripSpentThisRun: run.scripSpentThisRun + 35,
      shopPurchasesCount: run.shopPurchasesCount + 1,
      squadHp: nextHp,
      activeShop: { ...run.activeShop, reviveUsed: true },
    });
  };

  const handleShopCureStress = () => {
    if (!run || !run.activeShop || run.activeShop.stressCureUsed || run.runScrip < 22) return;
    const nextHp = { ...run.squadHp };
    for (const [cid, st] of Object.entries(nextHp)) {
      nextHp[cid] = { ...st, auditStress: Math.max(0, st.auditStress - 40) };
    }
    setRun({
      ...run,
      runScrip: run.runScrip - 22,
      scripSpentThisRun: run.scripSpentThisRun + 22,
      shopPurchasesCount: run.shopPurchasesCount + 1,
      squadHp: nextHp,
      activeShop: { ...run.activeShop, stressCureUsed: true },
    });
  };

  const handleShopTraining = () => {
    if (!run || !run.activeShop || run.activeShop.trainingUsed || run.runScrip < 40) return;
    const nextBonus = run.runStatBonusPercent + 10;
    const unlockedIds = save.unlockedStamps.map((s) => s.id);
    const nextHp = { ...run.squadHp };
    for (const [cid, st] of Object.entries(nextHp)) {
      const def = COURIER_MAP[cid];
      const prog = run.draftRosterOverrides[cid] ?? save.roster[cid];
      if (!def || !prog) continue;
      const bondLv = save.courierBonds?.[cid]?.level ?? 1;
      const stats = computeCourierStats(def, prog, unlockedIds, run.seals, nextBonus, bondLv);
      const diff = Math.max(0, stats.maxHp - st.maxHp);
      nextHp[cid] = {
        ...st,
        maxHp: stats.maxHp,
        hp: st.hp > 0 ? Math.min(stats.maxHp, st.hp + diff) : 0,
      };
    }
    setRun({
      ...run,
      runScrip: run.runScrip - 40,
      scripSpentThisRun: run.scripSpentThisRun + 40,
      shopPurchasesCount: run.shopPurchasesCount + 1,
      runStatBonusPercent: nextBonus,
      squadHp: nextHp,
      activeShop: { ...run.activeShop, trainingUsed: true },
    });
  };

  const grantSanctuaryBondXp = (activeRun: RunState) => {
    const squadIds = getRunSquadIds(activeRun, save);
    commitSave((prev) => addCourierBondXp(prev, squadIds, 25));
  };

  const handleSanctuaryRest = () => {
    if (!run) return;
    grantSanctuaryBondXp(run);
    const nextHp = { ...run.squadHp };
    for (const [cid, st] of Object.entries(nextHp)) {
      nextHp[cid] = {
        ...st,
        hp: st.hp > 0 ? Math.min(st.maxHp, st.hp + Math.round(st.maxHp * 0.45)) : 0,
        auditStress: Math.max(0, st.auditStress - 30),
      };
    }
    setRun(
      markCurrentNodeCleared({
        ...run,
        squadHp: nextHp,
        bondXpEarned: (run.bondXpEarned ?? 0) + 25,
      })
    );
  };

  const handleSanctuaryRevive = () => {
    if (!run) return;
    grantSanctuaryBondXp(run);
    const hasDowned = Object.values(run.squadHp).some((st) => st.hp <= 0);
    const nextHp = { ...run.squadHp };
    for (const [cid, st] of Object.entries(nextHp)) {
      if (hasDowned) {
        nextHp[cid] = {
          ...st,
          hp: st.hp <= 0 ? Math.round(st.maxHp * 0.55) : st.hp,
          auditStress: Math.max(0, st.auditStress - 20),
        };
      } else {
        nextHp[cid] = {
          ...st,
          ultGauge: Math.min(100, st.ultGauge + 35),
          auditStress: Math.max(0, st.auditStress - 45),
        };
      }
    }
    setRun(
      markCurrentNodeCleared({
        ...run,
        squadHp: nextHp,
        bondXpEarned: (run.bondXpEarned ?? 0) + 25,
      })
    );
  };

  const handleSanctuaryDrill = () => {
    if (!run) return;
    grantSanctuaryBondXp(run);
    setRun(
      markCurrentNodeCleared({
        ...run,
        runStatBonusPercent: run.runStatBonusPercent + 12,
        inkEarned: run.inkEarned + 15,
        bondXpEarned: (run.bondXpEarned ?? 0) + 25,
      })
    );
  };

  const handleShrineAudit = (
    courierId: string,
    proposedStats: CourierBaseStats | null,
    proposedGrade: StatGrade | null,
    payWith: 'scrip' | 'ink'
  ) => {
    if (!run) return;
    if (payWith === 'scrip') {
      if (run.runScrip < 28) return;
      const nextSave = applyStatReAudit(save, courierId, proposedStats, proposedGrade, 0);
      setSave(nextSave);
      setRun({
        ...run,
        runScrip: run.runScrip - 28,
        scripSpentThisRun: run.scripSpentThisRun + 28,
      });
    } else {
      if (save.auditInk < 15) return;
      setSave(applyStatReAudit(save, courierId, proposedStats, proposedGrade, 15));
    }
  };

  const handleShrineSoothe = () => {
    if (!run) return;
    const nextHp = { ...run.squadHp };
    for (const [cid, st] of Object.entries(nextHp)) {
      nextHp[cid] = { ...st, auditStress: Math.max(0, st.auditStress - 35) };
    }
    setRun({ ...run, squadHp: nextHp });
  };

  const handleChooseAnomaly = (
    choice: AnomalyChoice
  ): { summary: string; fateRoll?: FateDieRoll } => {
    if (!run) return { summary: '' };
    const res = applyAnomalyChoice(run, save, choice);
    setSave(res.save);
    setRun(res.run);
    return { summary: res.summary, fateRoll: res.fateRoll };
  };

  const handleContinueEndless = () => {
    if (!run) return;
    const advanced = advanceToNextWard({ ...run, outcome: 'in_progress' });
    if (advanced.worldId !== run.worldId) {
      const squadIds = getRunSquadIds(advanced, save);
      setTravelOverlay({
        worldId: advanced.worldId,
        leaderCourierId: squadIds[0] ?? 'kael-vance',
        onDone: () => {
          setTravelOverlay(null);
          setRun(advanced);
        },
      });
    } else {
      setRun(advanced);
    }
  };

  return (
    <>
      {(screen === 'cover' || coverDissolving) && (
        <div className={coverDissolving ? 'fixed inset-0 z-30 pointer-events-none' : ''}>
          <PassportCover
            serialId={save.playerSerialId}
            runsAttempted={save.runsAttempted}
            worldsUnlocked={save.unlockedWorlds.length}
            stampsCount={save.unlockedStamps.length}
            totalStamps={VISA_STAMPS.length}
            passportTrim={save.passportTrim}
            profile={save.profile}
            animPhase={coverAnimPhase}
            dissolveOut={coverDissolving}
            onOpen={handleOpenPassportAnimated}
            onSkipTransition={handleSkipCoverAnimation}
            onOpenHandbook={() => setHandbookOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onReplayPrologue={() => setPrologueOpen(true)}
            authUser={authUser}
            syncStatus={syncStatus}
            onOpenAuth={handleOpenAuthModal}
          />
        </div>
      )}

      {screen === 'booklet' && (
        <div
          className={
            bookletEntering
              ? 'origin-center animate-booklet-enter'
              : bookletExiting
              ? 'origin-center animate-booklet-exit pointer-events-none'
              : ''
          }
        >
          <PassportBooklet
            save={save}
            activeTab={activeTab}
            onSelectTab={(tab) => {
              if (tab === 'shop') {
                commitSave((prev) => refreshDutyFreeShop(prev));
              }
              setActiveTab(tab);
            }}
            onClosePassport={handleClosePassportAnimated}
            onDepartRun={handleDepartRun}
            onSelectWorld={handleSelectWorld}
            onSelectMode={handleSelectMode}
            onTogglePact={handleTogglePact}
            onClaimQuest={handleClaimQuest}
            onSelectHazardTier={handleSelectHazardTier}
            onSummon={handleSummon}
            onToggleSquadMember={handleToggleSquadMember}
            onUseManual={handleUseManual}
            onEquipSkill={handleEquipSkill}
            onEquipCharter={handleEquipCharter}
            onUpdateCosmetic={handleUpdateCosmetic}
            onToggleFoil={handleToggleFoil}
            onCraftFoil={handleCraftFoil}
            onSetFoilBioPhoto={handleSetFoilBioPhoto}
            onBuyDutyFreeSupply={handleBuyDutyFreeSupply}
            onBuyDutyFreeRequisition={handleBuyDutyFreeRequisition}
            onRestockDutyFree={handleRestockDutyFree}
            onBuyDutyFreeAtelier={handleBuyDutyFreeAtelier}
            onApplyStatAudit={handleApplyStatAudit}
            onRerollTraits={handleRerollTraits}
            onClaimCheckIn={handleClaimCheckIn}
            onClaimDirective={handleClaimDirective}
            onClaimMileageTier={handleClaimMileageTier}
            onEquipPassportTrim={handleEquipPassportTrim}
            onClaimCompendiumEntry={handleClaimCompendiumEntry}
            onSetDescriptionMode={handleSetDescriptionMode}
            onUpdateProfile={handleUpdateProfile}
            onTogglePinStamp={handleTogglePinStamp}
            onSaveItinerary={handleSaveItinerary}
            onLoadItinerary={handleLoadItinerary}
            onRegisterEnvoy={handleRegisterEnvoy}
            onRemoveEnvoy={handleRemoveEnvoy}
            onSelectEscort={handleSelectEscort}
            onExchangeAllPostcards={handleExchangeAllPostcards}
            onLaunchCalibrationDuel={handleLaunchCalibrationDuel}
            onLaunchJointRaid={handleLaunchJointRaid}
            onClaimRaidChest={handleClaimRaidChest}
            onOpenHandbook={() => setHandbookOpen(true)}
            onOpenSynergyManual={() => setSynergyManualOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            authUser={authUser}
            authMode={authMode}
            syncStatus={syncStatus}
            onOpenAuth={handleOpenAuthModal}
          />
        </div>
      )}

      {screen === 'expedition' && run && (
        <ExpeditionView
          run={run}
          save={save}
          onSelectNode={handleSelectNode}
          onUseScoutFlare={handleUseScoutFlare}
          onDismissTouchdown={handleDismissTouchdown}
          onSelectCourier={(cid) =>
            setRun((prev) =>
              prev && prev.combat
                ? { ...prev, combat: { ...prev.combat, selectedCourierId: cid } }
                : prev
            )
          }
          onSelectEnemy={(eid) =>
            setRun((prev) =>
              prev && prev.combat
                ? { ...prev, combat: { ...prev.combat, selectedEnemyId: eid } }
                : prev
            )
          }
          onCombatAction={handleCombatAction}
          onRelayStrike={handleRelayStrike}
          onDismissRelay={handleDismissRelay}
          onBraceAndShift={handleBraceAndShift}
          onEscortAssist={handleEscortAssist}
          onEscortSwap={handleEscortSwap}
          onEndTurn={handleEndPlayerTurn}
          onSkipEnemyTurn={handleSkipEnemyTurn}
          combatSpeed={combatSpeed}
          onToggleCombatSpeed={() => setCombatSpeed((s) => (s === 1 ? 2 : 1))}
          onDismissTurn1Coach={handleDismissTurn1Coach}
          onUseConsumable={handleUseConsumable}
          onPickDraftCourier={handlePickDraftCourier}
          onSetDescriptionMode={handleSetDescriptionMode}
          onChooseRewardSeal={(seal) => handleChooseSealAndClearNode(seal, false)}
          onSkipRewardSeal={handleSkipRewardSeal}
          onChooseCustomsSeal={(seal) => handleChooseSealAndClearNode(seal, true)}
          onBuyShopSeal={handleBuyShopSeal}
          onBuyShopConsumable={handleBuyShopConsumable}
          onBuyShopScoutFlare={handleBuyShopScoutFlare}
          onRerollShop={handleRerollShop}
          onShopHeal={handleShopHeal}
          onShopRevive={handleShopRevive}
          onShopTraining={handleShopTraining}
          onShopCureStress={handleShopCureStress}
          onSynthesizeSeals={handleSynthesizeSeals}
          onLeaveShop={() => setRun((prev) => (prev ? markCurrentNodeCleared(prev) : prev))}
          onSanctuaryRest={handleSanctuaryRest}
          onSanctuaryRevive={handleSanctuaryRevive}
          onSanctuaryDrill={handleSanctuaryDrill}
          onShrineAudit={handleShrineAudit}
          onShrineSoothe={handleShrineSoothe}
          onLeaveShrine={() => setRun((prev) => (prev ? markCurrentNodeCleared(prev) : prev))}
          onChooseAnomaly={handleChooseAnomaly}
          onCompleteAnomaly={() =>
            setRun((prev) => (prev ? markCurrentNodeCleared(prev) : prev))
          }
          onAbandonRun={() => finalizeRun(run, 'defeat')}
          onReturnToPassport={() => {
            setRun(null);
            setScreen('booklet');
          }}
          onReboardSameWorld={() => {
            const modeToReplay = run.mode;
            const worldToReplay = run.worldId;
            const questToReplay = run.activeQuestId;
            setRun(null);
            handleDepartRun(modeToReplay, worldToReplay, questToReplay);
          }}
          onContinueEndless={handleContinueEndless}
          onOpenHandbook={() => setHandbookOpen(true)}
          onOpenSynergyManual={() => setSynergyManualOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* STANDALONE EMBASSY CALIBRATION DUEL & JOINT TRANSIT RAID ARENA */}
      {screen === 'social_combat' && socialEncounter && (
        <div className="min-h-screen w-full bg-[#090D16] flex flex-col">
          <header className="w-full z-30 flex items-center justify-between gap-2 px-3 sm:px-6 py-2.5 bg-[#0E1525]/95 border-b border-[#C8A24A]/45">
            <div className="flex items-center gap-2 font-mono-tabular text-xs font-black text-[#E2C275]">
              {socialEncounter.kind === 'duel' ? (
                <Swords className="w-4 h-4 text-indigo-300" />
              ) : (
                <Handshake className="w-4 h-4 text-amber-300" />
              )}
              <span>
                {socialEncounter.kind === 'duel'
                  ? `EMBASSY CALIBRATION DUEL · VS ${socialEncounter.envoyName}`
                  : `JOINT TRANSIT DISPATCH · WITH ${socialEncounter.envoyName}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playPageFlip();
                setSocialEncounter(null);
                setActiveTab('registry');
                setScreen('booklet');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-950/75 hover:bg-red-900/85 border border-red-400/45 text-red-200 font-mono-tabular text-[10px] font-bold uppercase cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Exit to Registry</span>
            </button>
          </header>

          <main className="flex-1 flex flex-col">
            <CombatArenaView
              combat={socialEncounter.combat}
              run={socialEncounter.dummyRun}
              save={save}
              onSelectCourier={(cid) =>
                setSocialEncounter((prev) =>
                  prev
                    ? { ...prev, combat: { ...prev.combat, selectedCourierId: cid } }
                    : prev
                )
              }
              onSelectEnemy={(eid) =>
                setSocialEncounter((prev) =>
                  prev
                    ? { ...prev, combat: { ...prev.combat, selectedEnemyId: eid } }
                    : prev
                )
              }
              onAction={(actionType) => {
                if (socialEncounter.resultSummary) return;
                const prev = socialEncounter.combat;
                const next = executeCourierAction(
                  prev,
                  socialEncounter.dummyRun,
                  prev.selectedCourierId,
                  actionType,
                  prev.selectedEnemyId
                );
                if (next === prev) return;
                playCombatAudio(prev, next);
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              onRelayStrike={(cid) => {
                if (socialEncounter.resultSummary) return;
                const prev = socialEncounter.combat;
                const next = executeRelayStrike(prev, socialEncounter.dummyRun, cid);
                if (next === prev) return;
                playCombatAudio(prev, next);
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              onDismissRelay={() => {
                if (socialEncounter.resultSummary) return;
                const next = dismissPendingRelay(
                  socialEncounter.combat,
                  socialEncounter.dummyRun
                );
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              onBraceAndShift={(swapTarget) => {
                if (socialEncounter.resultSummary) return;
                const prev = socialEncounter.combat;
                const next = executeBraceAndShift(
                  prev,
                  socialEncounter.dummyRun,
                  prev.selectedCourierId,
                  swapTarget
                );
                if (next === prev) return;
                playCombatAudio(prev, next);
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              onEscortAssist={() => {
                if (socialEncounter.resultSummary) return;
                const prev = socialEncounter.combat;
                const next = executeEscortAssistStrike(prev);
                if (next === prev) return;
                playCombatAudio(prev, next);
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              onEscortSwap={(downedId) => {
                if (socialEncounter.resultSummary) return;
                const prev = socialEncounter.combat;
                const next = swapEscortForDownedCourier(prev, downedId);
                if (next === prev) return;
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              onEndTurn={() => {
                if (socialEncounter.resultSummary || socialEncounter.combat.phase !== 'player') return;
                const next = endPlayerTurn(socialEncounter.combat);
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              onSkipEnemyTurn={() => {
                if (socialEncounter.resultSummary) return;
                const prev = socialEncounter.combat;
                if (prev.phase !== 'enemy_pending' && prev.phase !== 'enemy_resolving') return;
                const next = resolveEnemyTurn(prev, socialEncounter.dummyRun);
                playCombatAudio(prev, next);
                settleSocialCombatIfEnded(socialEncounter, next);
              }}
              combatSpeed={combatSpeed}
              onToggleCombatSpeed={() => setCombatSpeed((s) => (s === 1 ? 2 : 1))}
              onUseConsumable={() => {}}
              onSetDescriptionMode={handleSetDescriptionMode}
              onOpenSynergyManual={() => setSynergyManualOpen(true)}
            />
          </main>

          {/* Settlement Modal for Duel Victory/Defeat or Joint Raid Completion */}
          {socialEncounter.resultSummary && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
              data-testid="social-combat-settlement"
            >
              <div className="archival-paper w-full max-w-md rounded-2xl border-2 border-[#C8A24A] p-6 text-[#1A1614] shadow-2xl space-y-4">
                <div className="text-center space-y-1">
                  <div className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.22em] text-[#8C6B28]">
                    {socialEncounter.kind === 'duel'
                      ? 'EMBASSY CALIBRATION RESULT'
                      : 'JOINT TRANSIT DISPATCH FILED'}
                  </div>
                  <h2 className="font-serif-editorial text-2xl font-bold text-[#0E1525]">
                    {socialEncounter.kind === 'duel'
                      ? socialEncounter.resultSummary.won
                        ? 'Calibration Victory!'
                        : 'Calibration Complete'
                      : 'Border Titan Volley Logged!'}
                  </h2>
                </div>

                {socialEncounter.kind === 'raid' ? (
                  <div className="p-3.5 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] space-y-1.5 font-mono-tabular text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#6B5B3E]">Your 6-Turn Volley:</span>
                      <span className="font-black text-[#0E1525]">
                        {socialEncounter.resultSummary.playerDamage?.toLocaleString()} DMG
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6B5B3E]">
                        {socialEncounter.envoyName} Support:
                      </span>
                      <span className="font-black text-indigo-800">
                        +{socialEncounter.resultSummary.partnerDamage?.toLocaleString()} DMG
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#E4DAC4] pt-1.5 text-sm">
                      <span className="font-bold text-[#8C6B28]">Combined Raid Damage:</span>
                      <span className="font-black text-emerald-800">
                        {socialEncounter.resultSummary.combinedDamage?.toLocaleString()} DMG
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-center text-[#4C556A]">
                    {socialEncounter.resultSummary.won
                      ? `You outmaneuvered ${socialEncounter.envoyName}'s 3-Courier Ghost Defense Squad!`
                      : `${socialEncounter.envoyName}'s defense held the line. Friendly calibration carries zero penalties.`}
                  </p>
                )}

                <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#0E1525] text-[#E2C275] font-mono-tabular text-xs font-black">
                  <Sparkles className="w-4 h-4" />
                  <span>+{socialEncounter.resultSummary.marksEarned} MINT MARKS CREDITED</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playStamp();
                    setSocialEncounter(null);
                    setActiveTab('registry');
                    setScreen('booklet');
                  }}
                  data-testid="social-settlement-return-btn"
                  className="w-full py-3 rounded-xl bg-[#1A2130] hover:bg-[#243048] text-[#E2C275] font-mono-tabular text-xs font-black uppercase tracking-[0.18em] border border-[#C8A24A] cursor-pointer"
                >
                  Return to Diplomatic Registry →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* GOLDEN "CLASSIFIED STAMP DECLASSIFIED!" TOAST BANNER */}
      {declassifiedToastIds.length > 0 && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[92vw] max-w-md pointer-events-auto"
          data-testid="classified-stamp-toast"
        >
          <div className="px-4 py-3 rounded-xl bg-gradient-to-r from-[#2D1F07] via-[#4A320C] to-[#2D1F07] border-2 border-[#FDE047] shadow-[0_14px_40px_rgba(0,0,0,0.85)] text-[#FEF3C7] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Award className="w-6 h-6 text-[#FDE047] shrink-0 animate-bounce" />
              <div className="min-w-0">
                <div className="font-mono-tabular text-[9.5px] font-black uppercase tracking-[0.2em] text-[#FDE047]">
                  CLASSIFIED STAMP DECLASSIFIED!
                </div>
                <div className="font-serif-editorial text-sm font-bold truncate">
                  {declassifiedToastIds
                    .map((id) => VISA_STAMPS.find((s) => s.id === id)?.title ?? id)
                    .join(' · ')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDeclassifiedToastIds([])}
              className="p-1 rounded bg-black/30 hover:bg-black/50 text-[#FDE047] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 7-Chapter Animated Motion-Ink Archival SVG Prologue & Interactive Induction */}
      {prologueOpen && (
        <PrologueSequence
          initialCallsign={save.profile.callsign}
          onComplete={handleCompletePrologue}
        />
      )}

      {/* 2-Act Passport Scanner -> Boarding Plane -> Left-to-Right Sky Flight -> Landing */}
      {travelOverlay && (
        <WorldTravelSequence
          targetWorldId={travelOverlay.worldId}
          serialId={save.playerSerialId}
          leaderCourierId={travelOverlay.leaderCourierId}
          leaderIsFoil={Boolean(
            save.roster[travelOverlay.leaderCourierId]?.hasFoil &&
              save.roster[travelOverlay.leaderCourierId]?.useFoil
          )}
          reducedVfx={save.settings.vfxIntensity === 'reduced'}
          onComplete={travelOverlay.onDone}
        />
      )}

      {/* Global Quick-Start Guide, Skill & Synergy Manual, Settings & Consular Account Vault */}
      <HandbookModal
        open={handbookOpen}
        onClose={() => setHandbookOpen(false)}
        onReplayPrologue={() => setPrologueOpen(true)}
        onOpenSynergyManual={() => setSynergyManualOpen(true)}
        isGuest={!authUser}
        onOpenAuth={handleOpenAuthModal}
      />
      <SynergyManualModal
        open={synergyManualOpen}
        onClose={() => setSynergyManualOpen(false)}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        save={save}
        authUser={authUser}
        authMode={authMode}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onOpenAuth={handleOpenAuthModal}
        onSyncNow={handleSyncNow}
        onSignOut={handleSignOut}
        onChangePassword={handleChangePassword}
        onUpdateSettings={handleUpdateSettings}
        onImportSave={handleImportSave}
        onResetSave={handleResetSave}
      />
      <AuthModal
        open={authModalOpen}
        initialTab={authModalTab}
        isGuest={!authUser}
        currentUsername={authUser?.username ?? null}
        guestSave={save}
        inActiveExpedition={screen === 'expedition' || screen === 'social_combat'}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </>
  );
}
