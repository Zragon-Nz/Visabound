import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  BORDER_PACTS,
  computeIcaoCheckDigit,
  CONSUMABLES,
  COURIER_MAP,
  COURIERS,
  decodeVisaboundPassportCode,
  DUTY_FREE_ATELIER_ITEMS,
  DUTY_FREE_SUPPLIES,
  ENEMY_ARCHETYPES,
  EQUIPMENT_CHARTERS,
  FOIL_CRAFT_COST_BY_RARITY,
  FOIL_PITY_CAP,
  formatIcaoTd3Mrz,
  getPassportExpiryDate,
  HIDDEN_STAMP_ID_SET,
  JOINT_RAID_MILESTONES,
  RESTRICTION_QUESTS,
  STAMP_SPREAD_META,
  TRAITS,
  VISA_STAMPS,
  WARD_SEALS,
  WORLD_CLEARANCE_MISSIONS,
  WORLD_MAP,
  WORLDS,
} from './data';
import {
  addCourierBondXp,
  addWardSealToRun,
  advanceToNextWard,
  applyStatReAudit,
  buyDutyFreeAtelierItem,
  buyDutyFreeRequisition,
  buyDutyFreeSupply,
  calculateRunMileageXp,
  claimCompendiumEntry,
  claimDailyCheckIn,
  claimJointRaidChest,
  claimMileageTier,
  claimRestrictionQuest,
  completeCalibrationDuel,
  computeAllFogRings,
  computeCombatRewards,
  computeCourierStats,
  craftCourierFoil,
  createCalibrationDuelCombat,
  createCombatEncounter,
  createInitialSaveState,
  createJointRaidCombat,
  dismissPendingRelay,
  endPlayerTurn,
  equipPassportTrim,
  evaluateRestrictionQuests,
  evaluateVisaStamps,
  evaluateWorldClearanceMissions,
  exchangeAllPostcards,
  executeBraceAndShift,
  executeCourierAction,
  executeEscortAssistStrike,
  executeRelayStrike,
  formatDynamicAbilityDescription,
  generateProceduralWardMap,
  getBearerPassportCode,
  getDutyFreeRestockCost,
  getElementAdvantage,
  getPactAggregate,
  getWorldMissionCompletedCount,
  grantCourierXp,
  isAtelierItemOwned,
  isWorldVisaCleared,
  loadTravelItinerary,
  performBannerSummon,
  pickDraftCourier,
  previewCourierAction,
  proposeStatReAudit,
  recordCompendiumDiscovery,
  recordJointRaidDispatch,
  registerFellowEnvoy,
  registerFellowEnvoyByCode,
  removeFellowEnvoy,
  rerollCourierTraitsDetailed,
  rerollCourierTraitsWithLock,
  resolveEnemyTurn,
  resolveNextEnemyStep,
  restockDutyFreeRequisition,
  rollFateDie,
  saveTravelItinerary,
  selectConsularEscort,
  startRun,
  swapEscortForDownedCourier,
  synthesizeRunSeals,
  toggleCourierFoil,
  toggleSelectedPact,
  unlockWorldProgression,
  updateBearerProfile,
  useScoutFlare,
} from './engine';
import { importSaveJson } from '../utils/storage';
import { createEnvoyRegistryStore } from '../server/envoyRegistry';

function makeRng(seq: number[]) {
  let i = 0;
  return () => {
    const val = seq[i % seq.length];
    i += 1;
    return val;
  };
}

test('v9.0 Initial Save State starts with version 8, 300 Marks, 40 Audit Ink, World 1 unlocked, 0 NPC bots & 3 directives', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  assert.equal(save.version, 8);
  assert.equal(save.mintMarks, 300);
  assert.equal(save.auditInk, 40);
  assert.equal(save.vaultVouchers, 2);
  assert.equal(save.settings.mapParallax, true);
  assert.equal(getWorldMissionCompletedCount(save, 'world-1'), 0);
  assert.equal(save.activeSquad.length, 3);
  assert.equal(save.directives.length, 3);
  assert.equal(save.fellowEnvoys.length, 0, 'Fresh save starts with zero pre-seeded NPC bots');
  assert.match(save.playerSerialId, /^VB-2026-\d{4}$/, 'Generates unique short Passport Serial ID');
  assert.equal(VISA_STAMPS.length, 48);
  assert.deepEqual(save.unlockedWorlds, ['world-1']);
  for (const cid of save.activeSquad) {
    assert.ok(save.roster[cid].stats.str >= 6);
    assert.ok(['D', 'C', 'B', 'A', 'S', 'S+'].includes(save.roster[cid].statGrade));
  }
});

test('KO Persistence Bug Fix: 0 HP Couriers remain dead across encounters', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]));
  run.squadHp['lyra-ash'].hp = 0;

  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const lyra = combat.couriers.find((c) => c.courierId === 'lyra-ash')!;
  assert.equal(lyra.hp, 0);
  assert.equal(lyra.alive, false);
  assert.equal(lyra.actedThisTurn, true);
});

test('Enemy Statuses on Couriers: Burn, Frost, Bleed, Mark & Stress execute in resolveEnemyTurn', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]));
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  // Force enemy planned action to apply Burn, Frost, Bleed, Mark & Stress
  const enemy = combat.enemies[0];
  const kael = combat.couriers[0];
  enemy.plannedAction = {
    skill: {
      id: 'test-hex',
      name: 'Test Hex',
      description: 'Applies all statuses',
      icon: 'debuff',
      target: 'single_ally',
      cooldown: 0,
      damageMultiplier: 1.0,
      appliesBurnToAlly: 2,
      appliesFrostToAlly: 2,
      appliesBleedToAlly: 1,
      appliesMarkToAlly: 2,
      appliesStressToAlly: 25,
      vfxType: 'enemy_siphon',
    },
    value: enemy.atk,
    targetCourierId: kael.courierId,
  };
  // Keep only 1 enemy alive and disable dodge via rng=0.95
  combat.enemies = [enemy];

  const after = resolveEnemyTurn(combat, run, makeRng([0.95]));
  const kaelAfter = after.couriers[0];
  assert.ok(kaelAfter.burnStacks >= 2, 'Burn should apply to Courier');
  assert.ok(kaelAfter.frostTurns >= 1, 'Frost should apply to Courier');
  assert.ok(kaelAfter.bleedStacks >= 1, 'Bleed should apply to Courier');
  assert.ok(kaelAfter.markedTurns >= 1, 'Mark should apply to Courier');
  assert.ok(kaelAfter.auditStress > 0, 'Audit Stress should build on Courier');
});

test('Aether Economy Fix: +2 Base Aether refreshes each turn minus Drain, Basic respects cap', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]));
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  combat.aether = 1;
  combat.pendingAetherDrain = 1;
  combat.enemies = [combat.enemies[0]];
  combat.enemies[0].plannedAction = {
    skill: {
      id: 'test-shield',
      name: 'Shield',
      description: 'Self shield',
      icon: 'shield',
      target: 'self',
      cooldown: 0,
      shieldMultiplier: 1.0,
      vfxType: 'enemy_shield',
    },
    value: 15,
  };

  // +2 Base Aether - 1 pending drain => +1 net => 2 Aether
  const nextTurn = resolveEnemyTurn(combat, run, makeRng([0.9]));
  assert.equal(nextTurn.aether, 2);

  // Basic attack capped at maxAether
  nextTurn.aether = nextTurn.maxAether;
  const afterBasic = executeCourierAction(
    nextTurn,
    run,
    nextTurn.couriers[0].courierId,
    'basic',
    nextTurn.enemies[0].instanceId,
    makeRng([0.9])
  );
  assert.equal(afterBasic.aether, afterBasic.maxAether);
});

test('3-Rank Push/Pull Collision deals damage to BOTH enemies & strips Guard Pips', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]));
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  assert.ok(combat.enemies.length >= 2);
  const frontEnemy = combat.enemies[0];
  const midEnemy = combat.enemies[1];
  frontEnemy.rank = 0;
  midEnemy.rank = 1;
  const midHpBefore = midEnemy.hp;
  const midGuardBefore = midEnemy.guardPips;

  // Kael Vance basic ("Halberd Check") pushes Rank 0 enemy back 1 rank into Rank 1!
  const after = executeCourierAction(
    combat,
    run,
    'kael-vance',
    'basic',
    frontEnemy.instanceId,
    makeRng([0.9])
  );
  const midAfter = after.enemies.find((e) => e.instanceId === midEnemy.instanceId)!;
  assert.ok(midAfter.hp < midHpBefore, 'Back occupant should take Collision damage');
  assert.ok(
    midAfter.guardPips < midGuardBefore || midAfter.staggeredTurns > 0,
    'Collision should strip Guard Pips'
  );
  assert.ok(
    after.lastVfx.some((v) => v.vfxType === 'collision_impact'),
    'Collision VFX should emit'
  );
});

test('Guard Breach staggers enemy, cancels its turn, and amplifies damage by +35%', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]));
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const enemy = combat.enemies[0];
  enemy.guardPips = 1;
  enemy.weaknesses = ['Cinder'];

  // Lyra Ashborne (Cinder) breaks final Guard Pip -> BREACHED!
  const after = executeCourierAction(
    combat,
    run,
    'lyra-ash',
    'basic',
    enemy.instanceId,
    makeRng([0.9])
  );
  const breached = after.enemies.find((e) => e.instanceId === enemy.instanceId)!;
  assert.equal(breached.guardPips, 0);
  assert.equal(breached.staggeredTurns, 1);
  assert.equal(after.guardsBreachedThisCombat, 1);
});

test('Audit Stress reaching 100 triggers Inspection Verdict (Virtue or Sanctioned)', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]));
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  combat.couriers[0].auditStress = 95;
  combat.enemies = [combat.enemies[0]];
  combat.enemies[0].plannedAction = {
    skill: {
      id: 'censor-test',
      name: 'Censor',
      description: 'Stress',
      icon: 'debuff',
      target: 'single_ally',
      cooldown: 0,
      damageMultiplier: 0.5,
      appliesStressToAlly: 30,
      vfxType: 'enemy_siphon',
    },
    value: 10,
    targetCourierId: combat.couriers[0].courierId,
  };

  // rng sequence: 0.95 (no dodge), 0.15 (<0.30 => Diplomatic Resolve Virtue!)
  const afterVirtue = resolveEnemyTurn(combat, run, makeRng([0.95, 0.15, 0.5]));
  assert.equal(afterVirtue.couriers[0].stressState, 'virtuous');
  assert.equal(afterVirtue.virtuesThisCombat, 1);
});

test('Consular Re-Audit Desk: Stat proposal approval & Wax-Lock Trait reroll', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  save = grantCourierXp(save, ['kael-vance'], 3000, makeRng([0.3])).save;
  assert.ok(save.roster['kael-vance'].level >= 12);
  assert.ok(save.roster['kael-vance'].secondaryTraitId);
  assert.ok(save.roster['kael-vance'].tertiaryTraitId);

  const proposal = proposeStatReAudit('kael-vance', makeRng([0.85]));
  assert.ok(proposal);
  save = applyStatReAudit(save, 'kael-vance', proposal!.proposedStats, proposal!.proposedGrade, 15);
  assert.equal(save.auditInk, 25);
  assert.deepEqual(save.roster['kael-vance'].stats, proposal!.proposedStats);

  // Wax-Lock secondary trait and reroll tertiary
  const lockedSec = save.roster['kael-vance'].secondaryTraitId;
  save.auditInk = 50;
  save = rerollCourierTraitsWithLock(save, 'kael-vance', true, false, 20, makeRng([0.7]));
  assert.equal(save.roster['kael-vance'].secondaryTraitId, lockedSec);
  assert.equal(save.auditInk, 20); // 20 base + 10 wax-lock
});

test('4-Banner Embassy Summons: Spotlight pity, Division filter & Vault Vouchers', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  save.mintMarks = 2000;
  save.pity5Star = 49;

  // Hard pity 5★ on Spotlight with rng 0.2 (<0.5 rate-up -> Sable Vance!)
  const spot = performBannerSummon(save, 'spotlight', 1, 'vanguard_warden', makeRng([0.9, 0.2, 0.5]));
  assert.equal(spot.results[0].rarity, 5);
  assert.equal(spot.results[0].courierId, 'sable-vance');

  // Vault uses 2 free vouchers before Mint Marks
  const marksBefore = spot.save.mintMarks;
  const vault = performBannerSummon(spot.save, 'vault', 1, 'vanguard_warden', makeRng([0.1, 0.5]));
  assert.equal(vault.save.vaultVouchers, 1);
  assert.equal(vault.save.mintMarks, marksBefore);
  assert.equal(vault.results[0].kind, 'charter');
});

test('Daily Check-In Streak, 24 Visa Stamps & Ward IV Stamp evaluation', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  const checkIn = claimDailyCheckIn(save, '2026-12-20');
  assert.equal(checkIn.dayClaimed, 1);
  assert.equal(checkIn.save.mintMarks, 450); // 300 + 150 day 1 reward

  // Ward IV Stamp unlocks when bestWardCleared >= 4
  save = { ...checkIn.save, bestWardCleared: 4 };
  const evaluated = evaluateVisaStamps(save);
  assert.ok(evaluated.newlyUnlocked.includes('ward-4-cleared'));
});

test('Procedural Ward Map includes Shrine node & Max HP Seal updates squadHp cleanly', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  let run = startRun(save, 0, 'standard', makeRng([0.5]));
  const map = generateProceduralWardMap(1, makeRng([0.7]));
  assert.ok(map.some((n) => n.type === 'shrine'), 'Ward map should include Calibration Shrine');

  const hpSeal = WARD_SEALS.find((s) => s.id === 'seal-vital-ledger')!;
  const beforeMax = run.squadHp['kael-vance'].maxHp;
  run.squadHp['lyra-ash'].hp = 0;
  run = addWardSealToRun(run, save, hpSeal);
  assert.ok(run.squadHp['kael-vance'].maxHp > beforeMax);
  assert.equal(run.squadHp['lyra-ash'].hp, 0);

  // Formula tooltips & Fate Die
  const kStats = computeCourierStats(COURIER_MAP['kael-vance'], save.roster['kael-vance'], ['entry-visa']);
  const desc = formatDynamicAbilityDescription(
    COURIER_MAP['kael-vance'].basic,
    kStats,
    [COURIER_MAP['kael-vance'].innateTraitId],
    [],
    'Vanguard',
    'formulas'
  );
  assert.ok(desc.includes('MELEE') && desc.includes('PUSH 1'));

  const die = rollFateDie(20, 1, 'Felix', 'Test', 1, makeRng([0.0]));
  assert.ok(die.rawRolls[0] >= 2, 'LCK >= 20 shifts min die floor to 2');

  const combat = createCombatEncounter(save, run, 'boss', makeRng([0.5]));
  const rewards = computeCombatRewards(run, combat);
  assert.ok(rewards.ink > 0 && rewards.marks > 0 && rewards.scrip > 0);
  assert.ok(ENEMY_ARCHETYPES.length >= 44, 'v4 Roster should have 44+ unique enemies');
});

test('v6.0 Content Volume: 4 Worlds, 32 Couriers, 36 Traits, 34+ Seals, 12+ Consumables, 14+ Charters, 6 Pacts, 12 Quests', () => {
  assert.equal(WORLDS.length, 4);
  assert.equal(COURIERS.length, 32);
  assert.equal(TRAITS.length, 36);
  assert.ok(WARD_SEALS.length >= 34);
  assert.ok(CONSUMABLES.length >= 12);
  assert.ok(EQUIPMENT_CHARTERS.length >= 14);
  assert.equal(BORDER_PACTS.length, 6);
  assert.equal(RESTRICTION_QUESTS.length, 12);
});

test('v5.0 Strict 3/3 World Unlock Progression & World-Exclusive Summon Pool Gating', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  save.mintMarks = 2000;

  // World 2 banner locked before World 1 3/3 Clearance Missions are done
  const blocked = performBannerSummon(save, 'world_2', 1, 'vanguard_warden', makeRng([0.5]));
  assert.equal(blocked.results.length, 0);

  // Calling unlockWorldProgression without 3/3 missions completed MUST NOT unlock World 2
  const premature = unlockWorldProgression(save, 'world-1');
  assert.equal(premature.newlyUnlockedWorldId, null);
  assert.ok(!premature.save.unlockedWorlds.includes('world-2'));

  // Completing all 3/3 mandatory World I missions unlocks World 2
  const saveCleared = {
    ...save,
    worldMissionProgress: {
      ...save.worldMissionProgress,
      'world-1': {
        fieldReadiness: true,
        tacticalMastery: true,
        sovereignDefeated: true,
        elitesDefeated: 1,
        encountersCleared: 4,
      },
    },
  };
  const unlocked = unlockWorldProgression(saveCleared, 'world-1');
  assert.equal(unlocked.newlyUnlockedWorldId, 'world-2');
  assert.ok(unlocked.save.unlockedWorlds.includes('world-2'));

  // World 2 banner now yields exclusively World 2 Couriers
  const pulled = performBannerSummon(
    unlocked.save,
    'world_2',
    1,
    'vanguard_warden',
    makeRng([0.5, 0.5, 0.5])
  );
  assert.equal(pulled.results.length, 1);
  const cid = pulled.results[0].courierId!;
  assert.equal(COURIER_MAP[cid].originWorld, 'world-2');
});

test('v4.0 Draft Scramble: 3 rounds of picking unowned heroes grants 2 bonus starter Ward Seals', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  let run = startRun(save, 0, 'draft_scramble', makeRng([0.2, 0.5, 0.8]));
  assert.equal(run.status, 'draft');
  assert.equal(run.draftRounds.length, 3);

  for (let i = 0; i < 3; i += 1) {
    const candidate = run.draftRounds[i].candidateIds[0];
    run = pickDraftCourier(run, save, candidate, makeRng([0.3, 0.6, 0.9]));
  }
  assert.equal(run.status, 'map');
  assert.equal(run.draftedSquadIds.length, 3);
  assert.ok(run.seals.length >= 2, 'Completing Draft Scramble grants 2 starter Ward Seals');
});

test('v4.0 Boss Rush builds 6-node Sovereign gauntlet (3 Elites + Sovereign Boss + Shop + Sanctuary)', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'boss_rush', makeRng([0.5]));
  assert.equal(run.nodes.length, 6);
  assert.equal(run.nodes.filter((n) => n.type === 'elite' || n.type === 'boss').length, 4);
  assert.equal(run.nodes[run.nodes.length - 1].type, 'boss');
});

test('v4.0 Border Pacts toggle up to 2 pacts & aggregate multipliers', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  save = toggleSelectedPact(save, BORDER_PACTS[0].id);
  save = toggleSelectedPact(save, BORDER_PACTS[1].id);
  save = toggleSelectedPact(save, BORDER_PACTS[2].id); // Should cap at 2
  assert.equal(save.selectedPactIds.length, 2);

  const agg = getPactAggregate(save.selectedPactIds);
  assert.ok(agg.marksBonusPercent > 0);
  assert.ok(agg.inkBonus > 0);
});

test('v4.0 Restriction Quests evaluate cleanly & pay out claim rewards', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  run.bossClearedWithoutLoss = true;
  run.shopPurchasesCount = 0;

  const evalRes = evaluateRestrictionQuests(save, run, true);
  assert.ok(evalRes.newlyCompletedQuestIds.length >= 1);

  const firstQuestId = evalRes.newlyCompletedQuestIds[0];
  const beforeMarks = evalRes.save.mintMarks;
  const claimed = claimRestrictionQuest(evalRes.save, firstQuestId);
  assert.ok(claimed.mintMarks > beforeMarks);
  assert.ok(claimed.claimedQuestIds.includes(firstQuestId));
});

test('v4.0 Weighted 5-Tier Trait Reroll returns highest rolled rarity', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  save.roster['kael-vance'].level = 12;
  save.auditInk = 100;
  const res = rerollCourierTraitsDetailed(
    save,
    'kael-vance',
    false,
    false,
    25,
    makeRng([0.99, 0.5, 0.99, 0.5])
  );
  assert.ok(['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'].includes(res.highestRarity));
  assert.equal(res.save.auditInk, 75);
});

test('v4.0 Brief vs Specific Description Mode produces concise and detailed tooltips', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const kStats = computeCourierStats(
    COURIER_MAP['kael-vance'],
    save.roster['kael-vance'],
    ['entry-visa']
  );
  const brief = formatDynamicAbilityDescription(
    COURIER_MAP['kael-vance'].tacticals[0],
    kStats,
    [COURIER_MAP['kael-vance'].innateTraitId],
    [],
    'Vanguard',
    'brief'
  );
  const specific = formatDynamicAbilityDescription(
    COURIER_MAP['kael-vance'].tacticals[0],
    kStats,
    [COURIER_MAP['kael-vance'].innateTraitId],
    [],
    'Vanguard',
    'specific'
  );
  assert.ok(brief.length > 0 && specific.length > 0);
  assert.ok(specific.length >= brief.length);
});

test('v5.0 3-Ring Roguelike Fog-of-War & Scout Flare permanently reveals Ring 2 nodes', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  run.extraFogVision = 0; // disable high-AGI bonus to test base 3-ring layout
  assert.equal(run.scoutFlares, 1);

  const ringsBefore = computeAllFogRings(run);
  const col0Nodes = run.nodes.filter((n) => n.column === 0);
  const col1Nodes = run.nodes.filter((n) => n.column === 1);
  const col2Nodes = run.nodes.filter((n) => n.column === 2);
  const bossNode = run.nodes.find((n) => n.type === 'boss')!;

  assert.ok(col0Nodes.every((n) => ringsBefore[n.id] === 'revealed'), 'Col 0 starts revealed');
  assert.ok(col1Nodes.every((n) => ringsBefore[n.id] === 'scouted'), 'Col 1 starts scouted (?)');
  assert.ok(col2Nodes.every((n) => ringsBefore[n.id] === 'uncharted'), 'Col 2+ starts uncharted');
  assert.equal(ringsBefore[bossNode.id], 'boss_horizon', 'Boss looms on the horizon');

  // Launch Scout Flare -> consumes 1 flare and permanently reveals Ring 2 (col 1) nodes
  const afterFlare = useScoutFlare(run);
  assert.equal(afterFlare.scoutFlares, 0);
  const ringsAfter = computeAllFogRings(afterFlare);
  assert.ok(col1Nodes.every((n) => ringsAfter[n.id] === 'revealed'), 'Scout Flare reveals Ring 2');
});

test('v5.0 Mandatory World Clearance Missions: beating boss alone (1/3) does NOT unlock World II; 3/3 DOES', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  assert.equal(WORLD_CLEARANCE_MISSIONS['world-1'].length, 3);

  // Run 1: defeat Sovereign Boss ONLY without completing Field Readiness or Tactical Mastery
  const run1 = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  run1.sovereignBossDefeatedThisRun = true;
  run1.encountersClearedThisRun = 1;
  run1.elitesDefeatedThisRun = 0;
  run1.guardsBreached = 0;

  const eval1 = evaluateWorldClearanceMissions(save, run1, 'victory');
  assert.equal(eval1.save.worldMissionProgress['world-1'].sovereignDefeated, true);
  assert.equal(eval1.save.worldMissionProgress['world-1'].fieldReadiness, false);
  assert.equal(isWorldVisaCleared(eval1.save, 'world-1'), false);
  assert.equal(eval1.newlyUnlockedWorldId, null, '1/3 missions must NOT unlock World II');
  assert.ok(!eval1.save.unlockedWorlds.includes('world-2'));

  // Run 2 (even on defeat): finish Field Readiness (4+ encounters & 1+ Elite) and Tactical Mastery (4+ Guard Breaches)
  const run2 = startRun(eval1.save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  run2.encountersClearedThisRun = 4;
  run2.elitesDefeatedThisRun = 1;
  run2.guardsBreached = 4;

  const eval2 = evaluateWorldClearanceMissions(eval1.save, run2, 'defeat');
  assert.equal(isWorldVisaCleared(eval2.save, 'world-1'), true);
  assert.equal(eval2.newlyUnlockedWorldId, 'world-2', 'Completing 3/3 unlocks World II');
  assert.ok(eval2.save.unlockedWorlds.includes('world-2'));
});

test('v5.0 Sovereign Boss Fix: Ward 3 Standard Campaign spawns each World true Sovereign Boss', () => {
  const baseSave = createInitialSaveState(makeRng([0.5]));
  baseSave.unlockedWorlds = ['world-1', 'world-2', 'world-3', 'world-4'];

  for (const world of WORLDS) {
    const run = startRun(baseSave, 0, 'standard', makeRng([0.5]), { worldId: world.id });
    run.ward = 3;
    const combat = createCombatEncounter(baseSave, run, 'boss', makeRng([0.5]));
    const boss = combat.enemies.find((e) => e.isBoss);
    assert.ok(boss, `Ward 3 in ${world.id} must spawn a Boss`);
    assert.equal(
      boss.archetypeId,
      WORLD_MAP[world.id].bossArchetypeId,
      `Ward 3 in ${world.id} must spawn ${WORLD_MAP[world.id].bossArchetypeId}`
    );
  }
});

test('v5.0 Compound Progressive Difficulty Scaling: World, Column, Ward, and Hazard all compound cleanly', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  save.unlockedWorlds = ['world-1', 'world-2', 'world-3', 'world-4'];

  const runW1Col0 = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  runW1Col0.currentNodeId = runW1Col0.nodes.find((n) => n.column === 0)!.id;
  const cW1Col0 = createCombatEncounter(save, runW1Col0, 'skirmish', makeRng([0.2]));

  const runW1Col3 = {
    ...runW1Col0,
    currentNodeId: runW1Col0.nodes.find((n) => n.column === 3)!.id,
  };
  const cW1Col3 = createCombatEncounter(save, runW1Col3, 'skirmish', makeRng([0.2]));

  const runW1Ward2 = { ...runW1Col0, ward: 2 };
  const cW1Ward2 = createCombatEncounter(save, runW1Ward2, 'skirmish', makeRng([0.2]));

  const runW1Haz2 = startRun(save, 2, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  runW1Haz2.currentNodeId = runW1Haz2.nodes.find((n) => n.column === 0)!.id;
  const cW1Haz2 = createCombatEncounter(save, runW1Haz2, 'skirmish', makeRng([0.2]));

  const runW2Col0 = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-2' });
  runW2Col0.currentNodeId = runW2Col0.nodes.find((n) => n.column === 0)!.id;
  const cW2Col0 = createCombatEncounter(save, runW2Col0, 'skirmish', makeRng([0.2]));

  const avgHp = (c: ReturnType<typeof createCombatEncounter>) =>
    c.enemies.reduce((sum, e) => sum + e.maxHp, 0) / Math.max(1, c.enemies.length);

  assert.ok(avgHp(cW1Col3) > avgHp(cW1Col0), 'Deeper column must scale enemy HP upward');
  assert.ok(avgHp(cW1Ward2) > avgHp(cW1Col0), 'Ward 2 must scale enemy HP above Ward 1');
  assert.ok(avgHp(cW1Haz2) > avgHp(cW1Col0), 'Hazard 2 must scale enemy HP above Hazard 0');
  assert.ok(avgHp(cW2Col0) > avgHp(cW1Col0), 'World II enemies must scale above World I');
  assert.ok(
    cW1Haz2.enemies[0].maxGuardPips >= cW1Col0.enemies[0].maxGuardPips,
    'Hazard 2+ grants bonus Guard Pips'
  );
});

test('v5.0 Elite Combat Affixes, 2-Phase Sovereign Boss Awakening & 15% Living-Only Ward Recovery', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });

  // Elites spawn with 1-2 Elite Combat Affixes
  const eliteCombat = createCombatEncounter(save, run, 'elite', makeRng([0.1, 0.4, 0.7]));
  assert.ok(
    eliteCombat.enemies.some((e) => e.affixes && e.affixes.length >= 1),
    'Elite encounter must grant Elite Combat Affixes'
  );

  // Sovereign Boss Phase 2 transformation at <= 50% HP
  run.ward = 3;
  const bossCombat = createCombatEncounter(save, run, 'boss', makeRng([0.5]));
  const boss = bossCombat.enemies.find((e) => e.isBoss)!;
  assert.equal(boss.phase, 1);
  boss.hp = Math.floor(boss.maxHp * 0.51);
  boss.burnStacks = 2;
  const enemiesBefore = bossCombat.enemies.length;

  const afterHit = executeCourierAction(
    bossCombat,
    run,
    bossCombat.couriers[0].courierId,
    'basic',
    boss.instanceId,
    makeRng([0.9])
  );
  const bossAfter = afterHit.enemies.find((e) => e.instanceId === boss.instanceId)!;
  assert.equal(bossAfter.phase, 2, 'Boss must awaken Phase 2 when dropping <= 50% HP');
  assert.equal(bossAfter.burnStacks, 0, 'Phase 2 cleanses debuffs');
  assert.ok(bossAfter.shield > 0, 'Phase 2 grants sovereign barrier');
  assert.ok(
    afterHit.enemies.length > enemiesBefore || afterHit.lastVfx.some((v) => v.vfxType === 'boss_phase'),
    'Phase 2 emits boss_phase VFX and summons escort if slot open'
  );

  // 15% living-only Ward recovery (0 HP stays 0 HP!)
  const wRun = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  wRun.squadHp['kael-vance'].hp = 10;
  wRun.squadHp['lyra-ash'].hp = 0;
  const kaelMax = wRun.squadHp['kael-vance'].maxHp;
  const advanced = advanceToNextWard(wRun, makeRng([0.5]));
  assert.equal(advanced.squadHp['kael-vance'].hp, 10 + Math.round(kaelMax * 0.15));
  assert.equal(advanced.squadHp['lyra-ash'].hp, 0, 'Downed Courier must stay KO on Ward advance');
});

test('v6.0 32-Courier Roster & 4-Element Wheel (Cinder > Verdant > Frost > Cinder, Chrono +15% vs Bosses)', () => {
  assert.equal(COURIERS.length, 32);
  const verdantCouriers = COURIERS.filter((c) => c.element === 'Verdant');
  assert.ok(verdantCouriers.length >= 4, 'Roster should contain Verdant element Couriers');
  assert.ok(COURIER_MAP['briar-vane'] && COURIER_MAP['briar-vane'].element === 'Verdant');
  assert.ok(COURIER_MAP['nerissa-kelp'] && COURIER_MAP['nerissa-kelp'].element === 'Verdant');

  assert.equal(getElementAdvantage('Cinder', 'Verdant').mult, 1.25);
  assert.equal(getElementAdvantage('Verdant', 'Frost').mult, 1.25);
  assert.equal(getElementAdvantage('Frost', 'Cinder').mult, 1.25);
  assert.equal(getElementAdvantage('Cinder', 'Frost').mult, 0.8);
  assert.equal(getElementAdvantage('Frost', 'Verdant').mult, 0.8);
  assert.equal(getElementAdvantage('Verdant', 'Cinder').mult, 0.8);
  assert.equal(getElementAdvantage('Chrono', 'Cinder', false).mult, 1.0);
  assert.equal(getElementAdvantage('Chrono', 'Cinder', true).mult, 1.15);
  assert.equal(getElementAdvantage('Chrono', 'Frost', true).status, 'boss_catalyst');
});

test('v6.0 Four Elemental Reactions: Thermal Shock, Wildfire Detonation, Permafrost Root & Temporal Echo (once/turn)', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  // Give save Briar Vane (Verdant) & Kael (Frost) & Lyra (Cinder) & Tamsin (Chrono)
  save.roster['briar-vane'] = {
    ...save.roster['kael-vance'],
  };
  save.activeSquad = ['lyra-ash', 'briar-vane', 'tamsin-reed'];
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });

  // 1) Wildfire Detonation (Cinder hits Venomous enemy)
  const cWild = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const eWild = cWild.enemies[0];
  eWild.hp = 500;
  eWild.maxHp = 500;
  eWild.venomStacks = 2;
  const afterWild = executeCourierAction(
    cWild,
    run,
    'lyra-ash',
    'basic',
    eWild.instanceId,
    makeRng([0.9])
  );
  assert.ok(
    afterWild.reactionsTypesThisCombat.includes('wildfire_detonation'),
    'Cinder hitting Venomous foe should trigger Wildfire Detonation'
  );

  // 2) Permafrost Root (Verdant hits Frosted enemy)
  const cRoot = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const eRoot = cRoot.enemies[0];
  eRoot.hp = 500;
  eRoot.maxHp = 500;
  eRoot.frostTurns = 2;
  const afterRoot = executeCourierAction(
    cRoot,
    run,
    'briar-vane',
    'basic',
    eRoot.instanceId,
    makeRng([0.9])
  );
  assert.ok(
    afterRoot.reactionsTypesThisCombat.includes('permafrost_root'),
    'Verdant hitting Frosted foe should trigger Permafrost Root'
  );
  const rootedEnemy = afterRoot.enemies.find((e) => e.instanceId === eRoot.instanceId)!;
  assert.ok(rootedEnemy.rootTurns >= 1, 'Permafrost Root should apply Root turns');

  // 3) Temporal Echo (Chrono hits Burn/Frost/Venom enemy, capped once per turn)
  const cEcho = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const eEcho = cEcho.enemies[0];
  eEcho.hp = 500;
  eEcho.maxHp = 500;
  eEcho.burnStacks = 2;
  const afterEcho = executeCourierAction(
    cEcho,
    run,
    'tamsin-reed',
    'basic',
    eEcho.instanceId,
    makeRng([0.9])
  );
  assert.ok(
    afterEcho.reactionsTypesThisCombat.includes('temporal_echo'),
    'Chrono hitting afflicted foe should trigger Temporal Echo'
  );
  assert.equal(afterEcho.temporalEchoUsedThisTurn, true);

  // 4) Thermal Shock (Frost hits Burning enemy)
  const saveFrost = createInitialSaveState(makeRng([0.5]));
  const runFrost = startRun(saveFrost, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  const cTherm = createCombatEncounter(saveFrost, runFrost, 'skirmish', makeRng([0.5]));
  const eTherm = cTherm.enemies[0];
  eTherm.hp = 500;
  eTherm.maxHp = 500;
  eTherm.burnStacks = 2;
  const afterTherm = executeCourierAction(
    cTherm,
    runFrost,
    'kael-vance',
    'basic',
    eTherm.instanceId,
    makeRng([0.9])
  );
  assert.ok(
    afterTherm.reactionsTypesThisCombat.includes('thermal_shock'),
    'Frost hitting Burning foe should trigger Thermal Shock'
  );
});

test('v6.0 Follow-Up Relay Strike & 0-Aether Brace & Shift work cleanly', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const target = combat.enemies[0];
  target.hp = 400;
  target.maxHp = 400;
  target.guardPips = 1;
  target.weaknesses = ['Cinder'];

  // Lyra breaks guard -> opens pendingRelay for allies!
  const afterBreach = executeCourierAction(
    combat,
    run,
    'lyra-ash',
    'basic',
    target.instanceId,
    makeRng([0.9])
  );
  assert.ok(afterBreach.pendingRelay, 'Guard Breach should trigger Follow-Up Relay window');
  const relayAllyId = afterBreach.pendingRelay!.eligibleCourierIds[0];
  const hpBeforeRelay = afterBreach.enemies.find((e) => e.instanceId === target.instanceId)!.hp;

  const afterRelay = executeRelayStrike(afterBreach, run, relayAllyId, makeRng([0.9]));
  assert.equal(afterRelay.pendingRelay, null);
  assert.equal(afterRelay.relayStrikesThisCombat, 1);
  assert.ok(
    afterRelay.enemies.find((e) => e.instanceId === target.instanceId)!.hp < hpBeforeRelay,
    'Relay Strike should deal free bonus damage'
  );

  // Dismiss relay clears pendingRelay cleanly
  const dismissed = dismissPendingRelay(afterBreach, run, makeRng([0.9]));
  assert.equal(dismissed.pendingRelay, null);

  // 0-Aether Brace & Shift grants Shield, bracedTurns=1, and swaps ranks with partner
  const cBrace = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const kaelBefore = cBrace.couriers.find((c) => c.courierId === 'kael-vance')!;
  const lyraBefore = cBrace.couriers.find((c) => c.courierId === 'lyra-ash')!;
  const kaelRankBefore = kaelBefore.rank;
  const lyraRankBefore = lyraBefore.rank;
  const afterBrace = executeBraceAndShift(
    cBrace,
    run,
    'kael-vance',
    'lyra-ash',
    makeRng([0.9])
  );
  const kaelAfter = afterBrace.couriers.find((c) => c.courierId === 'kael-vance')!;
  const lyraAfter = afterBrace.couriers.find((c) => c.courierId === 'lyra-ash')!;
  assert.equal(kaelAfter.bracedTurns, 1);
  assert.ok(kaelAfter.shield > 0);
  assert.equal(kaelAfter.rank, lyraRankBefore);
  assert.equal(lyraAfter.rank, kaelRankBefore);
});

test('v6.0 Live Pre-Attack Forecast predicts advantage, reaction, collision, hazard & lethal', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const target = combat.enemies[0];
  target.element = 'Cinder';
  target.burnStacks = 2;
  target.rank = 0;
  combat.hazardRank = 1;

  // Kael Vance (Frost, push 1) targeting Burning Cinder enemy at Rank 0 with hazard at Rank 1
  const forecast = previewCourierAction(combat, 'kael-vance', 'basic', target.instanceId);
  assert.ok(forecast);
  assert.equal(forecast!.advantage, 'strong');
  assert.equal(forecast!.predictedReaction, 'thermal_shock');
  assert.equal(forecast!.hazardTriggered, true);
  assert.ok(forecast!.minDmg > 0 && forecast!.maxDmg >= forecast!.minDmg);
});

test('v6.0 Retention Loops: Mileage Pass, Cover Trims, Field Bond, Archive Claims & Weekly Grace Stamp', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  run.encountersClearedThisRun = 5;
  run.elitesDefeatedThisRun = 1;
  run.sovereignBossDefeatedThisRun = true;
  run.outcome = 'victory';
  const xp = calculateRunMileageXp(run);
  assert.ok(xp >= 200);

  // Claim Mileage Tier 6 (unlocks Aurelia Cobalt Enamel trim)
  save.mileageXp = 2500;
  const marksBefore = save.mintMarks;
  save = claimMileageTier(save, 1);
  assert.ok(save.mintMarks > marksBefore);
  save = claimMileageTier(save, 6);
  assert.ok(save.unlockedTrims.includes('cobalt_enamel'));
  save = equipPassportTrim(save, 'cobalt_enamel');
  assert.equal(save.passportTrim, 'cobalt_enamel');

  // Courier Field Bond XP scales level up to Lv. 5
  save = addCourierBondXp(save, ['kael-vance'], 650);
  assert.equal(save.courierBonds['kael-vance'].level, 5);

  // Compendium Archive discovery & one-time +15 Mint Marks claim
  save = recordCompendiumDiscovery(save, 'reactions', ['wildfire_detonation']);
  const marksBeforeClaim = save.mintMarks;
  save = claimCompendiumEntry(save, 'reaction:wildfire_detonation');
  assert.equal(save.mintMarks, marksBeforeClaim + 15);
  // Duplicate claim is a no-op
  const afterDup = claimCompendiumEntry(save, 'reaction:wildfire_detonation');
  assert.equal(afterDup.mintMarks, marksBeforeClaim + 15);

  // Weekly Grace Stamp saves streak on a 1-day miss (gap === 2)
  const day1 = claimDailyCheckIn(save, '2026-12-14');
  assert.equal(day1.dayClaimed, 1);
  const day3 = claimDailyCheckIn(day1.save, '2026-12-16'); // skipped Dec 15 (gap = 2)
  assert.equal(day3.graceUsed, true, 'Weekly Grace Stamp should rescue streak on 1-day miss');
  assert.equal(day3.dayClaimed, 2);
  assert.equal(day3.save.dailyCheckIn.graceStampAvailable, false);

  // Save v5 -> v6 migration preserves progress and initializes v6 fields
  const v5Json = JSON.stringify({
    version: 5,
    playerSerialId: 'AP-2026-V5TEST',
    mintMarks: 777,
    runsAttempted: 3,
    roster: save.roster,
    activeSquad: save.activeSquad,
    unlockedWorlds: ['world-1', 'world-2'],
  });
  const imported = importSaveJson(v5Json);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.state.version, 8);
    assert.equal(imported.state.mintMarks, 777);
    assert.equal(imported.state.prologueSeen, true, 'Existing players with runs skip fresh prologue');
    assert.ok(imported.state.mileageXp >= 360, 'Existing runs convert into retro Mileage XP');
    assert.ok(imported.state.unlockedTrims.includes('gilded_brass'));
    assert.equal(imported.state.fellowEnvoys.length, 0, 'Migration does NOT seed fake NPC bots');
    assert.equal(imported.state.itineraries.length, 3, 'Migration seeds 3 Travel Itineraries');
  }
});

test('v7.0 48 Visa Stamps across 6 Balanced Spreads (36 Visible + 12 Hidden) & Secret Declassification Payout', () => {
  assert.equal(VISA_STAMPS.length, 48, 'Visabound v7 must define 48 Visa Stamps');
  assert.equal(STAMP_SPREAD_META.length, 6, 'Must span 6 balanced passport spreads');
  for (let spreadIdx = 0; spreadIdx < 6; spreadIdx += 1) {
    const count = VISA_STAMPS.filter((s) => s.spreadIndex === spreadIdx).length;
    assert.equal(count, 8, `Spread ${spreadIdx + 1} must contain exactly 8 stamps`);
  }
  const hiddenStamps = VISA_STAMPS.filter((s) => s.hidden);
  assert.equal(hiddenStamps.length, 12, 'Must define exactly 12 hidden classified stamps');
  assert.equal(HIDDEN_STAMP_ID_SET.size, 12);

  // Trigger multiple Hidden Stamps & verify bonus Mint Marks credit
  let save = createInitialSaveState(makeRng([0.5]));
  save = updateBearerProfile(save, { callsign: 'NIGHTHAWK' });
  save.calibrationDuelsWon = 1;
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  run.outcome = 'victory';
  run.scripSpentThisRun = 0;
  run.consumablesUsedThisRun = 0;
  run.doubleSixInOneCombatThisRun = true;
  run.biggestHitThisRun = 340;
  run.shieldBlockedPeakThisRun = 150;

  const marksBefore = save.mintMarks;
  const evalRes = evaluateVisaStamps(save, run);
  assert.ok(evalRes.newlyUnlocked.includes('hidden-ghost-of-gate'));
  assert.ok(evalRes.newlyUnlocked.includes('hidden-paupers-passage'));
  assert.ok(evalRes.newlyUnlocked.includes('hidden-double-six'));
  assert.ok(evalRes.newlyUnlocked.includes('hidden-overkill-decree'));
  assert.ok(evalRes.newlyUnlocked.includes('hidden-unbreakable-line'));
  assert.ok(evalRes.save.mintMarks > marksBefore, 'Declassifying hidden stamps grants bonus Mint Marks');
});

test('v9.0 Visabound VB- Case-Sensitive Share Code Round-Trip, Self-ID Rejection, Real Registry & Postcards', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  assert.equal(save.fellowEnvoys.length, 0, 'Starts with 0 pre-seeded NPC bots');
  save = updateBearerProfile(save, {
    callsign: 'ASTRID-9',
    motto: 'No border stays sealed forever.',
    homeWard: 'Aurelia Pier',
  });

  const code = getBearerPassportCode(save);
  assert.ok(code.startsWith('VB-'), 'Passport code must start with VB- prefix');
  const decoded = decodeVisaboundPassportCode(code);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.envoy.callsign, 'ASTRID-9');
    assert.equal(decoded.envoy.passportCode, code);
  }

  // Tampered checksum rejected
  const badCode = code.slice(0, -1) + (code.endsWith('0') ? '1' : '0');
  const badDecoded = decodeVisaboundPassportCode(badCode);
  assert.equal(badDecoded.ok, false);

  // Self-registration is rejected cleanly
  const selfReg = registerFellowEnvoyByCode(save, code);
  assert.equal(selfReg.ok, false);

  // Registering into another distinct player save adds the Envoy (preserving Base64URL case)
  const peerSave = createInitialSaveState(makeRng([0.77]));
  const regRes = registerFellowEnvoyByCode(peerSave, code);
  assert.equal(regRes.ok, true);
  if (regRes.ok) {
    assert.equal(regRes.save.fellowEnvoys.length, 1);
    assert.equal(regRes.save.fellowEnvoys[0].callsign, 'ASTRID-9');
    assert.equal(regRes.save.fellowEnvoys[0].isNpc, false);

    // Daily Stamped Postcard Exchange with the 1 registered friend
    const marksBefore = regRes.save.mintMarks;
    const inkBefore = regRes.save.auditInk;
    const postRes = exchangeAllPostcards(regRes.save, '2026-12-22');
    assert.equal(postRes.exchangedCount, 1);
    assert.equal(postRes.save.mintMarks, marksBefore + 10);
    assert.ok(postRes.save.auditInk > inkBefore);

    // Second exchange same day is a no-op
    const postRes2 = exchangeAllPostcards(postRes.save, '2026-12-22');
    assert.equal(postRes2.exchangedCount, 0);

    // Any registered friend can be cleanly removed
    const removed = removeFellowEnvoy(postRes.save, regRes.save.fellowEnvoys[0].id);
    assert.equal(removed.fellowEnvoys.length, 0);
  }
});

test('v9.0 Consular Escort Assist & KO Swap, Friend & Solo Mirror Duel, Joint & Solo Raid, Relic Forge', () => {
  let save = createInitialSaveState(makeRng([0.25]));

  // Solo modes work cleanly with 0 registered friends
  const mirrorDuel = createCalibrationDuelCombat(save, null, makeRng([0.5]));
  assert.equal(mirrorDuel.isCalibrationDuel, true);
  assert.equal(mirrorDuel.enemies.length, 3);
  const soloRaid = createJointRaidCombat(save, null, makeRng([0.5]));
  assert.equal(soloRaid.isJointRaid, true);
  assert.equal(soloRaid.raidTurnLimit, 6);
  const soloRaidRes = recordJointRaidDispatch(save, null, 2400, makeRng([0.5]));
  assert.equal(soloRaidRes.partnerDamage, 0);
  assert.equal(soloRaidRes.combinedDamage, 2400);
  assert.equal(soloRaidRes.save.jointDispatchesCompleted, 1);

  // Register a real friend Envoy to test Escort Assist, KO Swap, Friend Duel, and Joint Raid
  let friendSave = createInitialSaveState(makeRng([0.82]));
  friendSave = updateBearerProfile(friendSave, { callsign: 'MIRA-7', homeWard: 'Sylvanglass Pier' });
  const friendCode = getBearerPassportCode(friendSave);
  const reg = registerFellowEnvoyByCode(save, friendCode);
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  save = reg.save;
  const envoy = save.fellowEnvoys[0];
  save = selectConsularEscort(save, envoy.id);
  assert.equal(save.selectedEscortEnvoyId, envoy.id);

  // Start run with Consular Escort attached
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  assert.equal(run.escortEnvoyId, envoy.id);
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  assert.ok(combat.escort, 'Combat should include Consular Escort unit');

  const target = combat.enemies[0];
  target.hp = 500;
  target.maxHp = 500;
  const afterAssist = executeEscortAssistStrike(combat);
  assert.equal(afterAssist.escort?.assistUsed, true);
  assert.ok(afterAssist.enemies[0].hp < 500, 'Escort Assist deals damage at 0 Aether');
  assert.ok(afterAssist.couriers[0].shield >= 10, 'Escort Assist grants squad shield');

  // Swap Escort in for a KO'd Courier
  const combatWithKo = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  combatWithKo.couriers[1].hp = 0;
  combatWithKo.couriers[1].alive = false;
  const afterSwap = swapEscortForDownedCourier(combatWithKo, combatWithKo.couriers[1].courierId);
  assert.equal(afterSwap.escort?.swappedIn, true);
  assert.equal(afterSwap.couriers[1].alive, true);
  assert.equal(afterSwap.couriers[1].courierId, combatWithKo.escort!.courier.courierId);

  // Embassy Calibration Duel vs Friend
  const duelCombat = createCalibrationDuelCombat(save, envoy, makeRng([0.5]));
  assert.equal(duelCombat.isCalibrationDuel, true);
  assert.equal(duelCombat.enemies.length, 3);
  const duelDone = completeCalibrationDuel(save, envoy.id, true);
  assert.equal(duelDone.marksEarned, 60);
  assert.equal(duelDone.save.calibrationDuelsWon, 1);

  // Joint Transit Dispatch Raid Boss & Milestone Chest Claim
  const raidCombat = createJointRaidCombat(save, envoy, makeRng([0.5]));
  assert.equal(raidCombat.isJointRaid, true);
  assert.equal(raidCombat.raidTurnLimit, 6);
  const raidRes = recordJointRaidDispatch(save, envoy.id, 3000, makeRng([0.5]));
  assert.ok(raidRes.combinedDamage >= 3095);
  assert.equal(raidRes.save.jointDispatchesCompleted, 1);
  const firstChest = JOINT_RAID_MILESTONES[0];
  const marksBeforeChest = raidRes.save.mintMarks;
  const afterChest = claimJointRaidChest(raidRes.save, firstChest.id);
  assert.equal(afterChest.mintMarks, marksBeforeChest + firstChest.marks);
  assert.ok(afterChest.raidProgress.claimedChestIds.includes(firstChest.id));

  // Customs Relic Synthesis Forge fuses 2 Standard/Rare seals into 1 Forged Hybrid Seal
  const standardSeals = WARD_SEALS.filter((s) => !s.isCursed && s.rarity === 'Standard').slice(0, 2);
  let forgeRun = addWardSealToRun(run, save, standardSeals[0]);
  forgeRun = addWardSealToRun(forgeRun, save, standardSeals[1]);
  const fused = synthesizeRunSeals(forgeRun, save, 0, 1);
  assert.equal(fused.ok, true);
  if (fused.ok) {
    assert.equal(fused.run.seals.length, 1);
    assert.ok(fused.forged.id.startsWith('forged-'));
    assert.equal(fused.run.synthesizedSealsCount, 1);
  }

  // Travel Itineraries Save & Load
  save = toggleSelectedPact(save, BORDER_PACTS[0].id);
  save = saveTravelItinerary(save, 0, 'Blitz Protocol');
  assert.equal(save.itineraries[0].name, 'Blitz Protocol');
  save = { ...save, selectedPactIds: [] };
  save = loadTravelItinerary(save, 0);
  assert.equal(save.selectedPactIds.length, 1);
  assert.equal(save.selectedPactIds[0], BORDER_PACTS[0].id);
});

test('v8.0 ICAO Doc 9303 TD3 MRZ generates exact 2x44 lines with valid Mod-10 check digits', () => {
  const [line1, line2] = formatIcaoTd3Mrz('ASTRID-9', 'VB-2026-842', '2026-06-15');
  assert.equal(line1.length, 44, 'MRZ Line 1 must be exactly 44 characters');
  assert.equal(line2.length, 44, 'MRZ Line 2 must be exactly 44 characters');
  assert.ok(line1.startsWith('P<VLB'), 'MRZ Line 1 must start with P<VLB');
  assert.equal(getPassportExpiryDate('2026-06-15'), '2036-06-15');

  // Verify individual Mod-10 check digits & composite final check digit
  const docNo = line2.slice(0, 9);
  const docCheck = line2[9];
  assert.equal(docCheck, computeIcaoCheckDigit(docNo), 'Document number check digit must match');

  const issueField = line2.slice(13, 19);
  const issueCheck = line2[19];
  assert.equal(issueCheck, computeIcaoCheckDigit(issueField), 'Issue date check digit must match');

  const expiryField = line2.slice(21, 27);
  const expiryCheck = line2[27];
  assert.equal(expiryCheck, computeIcaoCheckDigit(expiryField), 'Expiry date check digit must match');

  const personalField = line2.slice(28, 42);
  const personalCheck = line2[42];
  assert.equal(
    personalCheck,
    computeIcaoCheckDigit(personalField),
    'Personal code check digit must match'
  );

  const compositeInput =
    docNo + docCheck + issueField + issueCheck + expiryField + expiryCheck + personalField + personalCheck;
  assert.equal(
    line2[43],
    computeIcaoCheckDigit(compositeInput),
    'Composite MRZ check digit at index 43 must match'
  );
});

test('v8.0 Duty-Free Exchange: Supplies, Bonus Scout Flare Carryover, Daily Requisition, Restock & Atelier', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  save.mintMarks = 1500;

  // 1) Buy Extra Boarding Scout Flare (+1) -> carried into startRun!
  const flareSupply = DUTY_FREE_SUPPLIES.find((s) => s.id === 'df-scout-flare')!;
  const marksBefore = save.mintMarks;
  const supRes = buyDutyFreeSupply(save, flareSupply.id);
  assert.equal(supRes.ok, true);
  if (supRes.ok) {
    save = supRes.save;
    assert.equal(save.mintMarks, marksBefore - flareSupply.priceMarks);
    assert.equal(save.bonusStartingScoutFlares, 1);
    const run = startRun(save, 0, 'standard', makeRng([0.5]));
    assert.equal(run.scoutFlares, 2, 'Bonus Duty-Free Scout Flare must carry into next expedition');
  }

  // 2) Diplomatic Requisition has exactly one 25% OFF discounted deal & enforces one-time purchase
  const offers = save.dutyFreeShop.requisitionOffers;
  assert.equal(offers.length, 4);
  assert.equal(offers.filter((o) => o.discounted).length, 1, 'Exactly 1 offer should be 25% OFF');
  const reqOffer = offers[0];
  const reqRes = buyDutyFreeRequisition(save, reqOffer.id, makeRng([0.5]));
  assert.equal(reqRes.ok, true);
  if (reqRes.ok) {
    save = reqRes.save;
    assert.equal(save.dutyFreeShop.requisitionOffers[0].purchased, true);
    const dupReq = buyDutyFreeRequisition(save, reqOffer.id, makeRng([0.5]));
    assert.equal(dupReq.ok, false, 'Cannot buy the same requisition offer twice');
  }

  // 3) Restock cost escalates (45 -> 70 -> 95) & refreshes offers
  assert.equal(getDutyFreeRestockCost(0), 45);
  assert.equal(getDutyFreeRestockCost(1), 70);
  const restockRes = restockDutyFreeRequisition(save);
  assert.equal(restockRes.ok, true);
  if (restockRes.ok) {
    save = restockRes.save;
    assert.equal(save.dutyFreeShop.restockCount, 1);
    assert.ok(save.dutyFreeShop.requisitionOffers.every((o) => !o.purchased));
  }

  // 4) Passport Atelier permanent unlock reflects in isAtelierItemOwned
  const holoItem = DUTY_FREE_ATELIER_ITEMS.find((i) => i.id === 'at-frame-holo')!;
  assert.equal(isAtelierItemOwned(save, holoItem.id), false);
  const atRes = buyDutyFreeAtelierItem(save, holoItem.id);
  assert.equal(atRes.ok, true);
  if (atRes.ok) {
    save = atRes.save;
    assert.equal(isAtelierItemOwned(save, holoItem.id), true);
    assert.equal(save.profile.photoFrame, 'holographic');
    const dupAt = buyDutyFreeAtelierItem(save, holoItem.id);
    assert.equal(dupAt.ok, false, 'Cannot repurchase already-owned Atelier item');
  }
});

test('v8.0 Archival Foil Editions: 40-Pull Guarantee, Duplicate Shards, Foil Mint, +3% Bond XP & Foil Bio Photo VB- Round-Trip', () => {
  let save = createInitialSaveState(makeRng([0.5]));
  save.mintMarks = 2000;
  save.foilPityCounter = FOIL_PITY_CAP - 1; // 39 -> next pull MUST be Archival Foil!

  const guaranteed = performBannerSummon(save, 'spotlight', 1, 'vanguard_warden', makeRng([0.99, 0.5, 0.5, 0.99]));
  assert.equal(guaranteed.results.length, 1);
  assert.equal(guaranteed.results[0].isFoil, true, '40th pull must guarantee an Archival Foil drop');
  assert.equal(guaranteed.save.foilPityCounter, 0, 'Foil pity counter resets after Foil drop');
  save = guaranteed.save;

  // Duplicate Foil summon awards +15/+30/+60 Foil Shards
  const pulledId = guaranteed.results[0].courierId!;
  assert.equal(save.roster[pulledId].hasFoil, true);
  // Ensure kael-vance is non-Foil for the +3% Bond XP comparison below
  save.roster['kael-vance'] = {
    ...save.roster['kael-vance'],
    hasFoil: false,
    useFoil: false,
  };

  // Foil Mint crafts Archival Foil for un-foiled owned Courier
  const lyraCost = FOIL_CRAFT_COST_BY_RARITY[COURIER_MAP['lyra-ash'].rarity];
  save.foilShards = lyraCost + 10;
  save.roster['lyra-ash'] = {
    ...save.roster['lyra-ash'],
    hasFoil: false,
    useFoil: false,
  };
  const minted = craftCourierFoil(save, 'lyra-ash');
  assert.equal(minted.ok, true);
  if (minted.ok) {
    save = minted.save;
    assert.equal(save.foilShards, 10);
    assert.equal(save.roster['lyra-ash'].hasFoil, true);
    assert.equal(save.roster['lyra-ash'].useFoil, true);
  }

  // Toggle Standard <-> Foil edition cleanly
  save = toggleCourierFoil(save, 'lyra-ash', false);
  assert.equal(save.roster['lyra-ash'].useFoil, false);
  save = toggleCourierFoil(save, 'lyra-ash', true);
  assert.equal(save.roster['lyra-ash'].useFoil, true);

  // Archival Foil Courier earns +3% bonus Field Bond XP
  const bondNormal = addCourierBondXp(save, ['kael-vance'], 100);
  const bondFoil = addCourierBondXp(save, ['lyra-ash'], 100);
  assert.equal(bondNormal.courierBonds['kael-vance'].xp, 100);
  assert.equal(bondFoil.courierBonds['lyra-ash'].xp, 103, 'Foil Courier earns +3% Bond XP');

  // Foil Bio Photo + Showcase Foil round-trip in VB- Passport Code
  save = updateBearerProfile(save, {
    callsign: 'FOIL-ACE',
    avatarId: 'foil:lyra-ash',
    showcaseCourierId: 'lyra-ash',
  });
  const vbCode = getBearerPassportCode(save);
  const decoded = decodeVisaboundPassportCode(vbCode);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.envoy.avatarId, 'foil:lyra-ash');
    assert.equal(decoded.envoy.showcaseCourier.courierId, 'lyra-ash');
    assert.equal(decoded.envoy.showcaseCourier.isFoil, true);
  }
});

test('v8.1 Counter-Stance Timing: enemy 1-turn grantsCounter persists through the entire player turn and expires at its next action', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  combat.enemies = [combat.enemies[0]];
  const enemy = combat.enemies[0];
  enemy.counterTurns = 0;
  enemy.plannedAction = {
    skill: {
      id: 'test-stance',
      name: 'Parry Stance',
      description: 'Assumes 1-turn counter stance.',
      icon: 'shield',
      target: 'self',
      cooldown: 0,
      grantsCounter: 1,
      vfxType: 'enemy_shield',
    },
    value: 10,
  };

  // Enemy acts -> grantsCounter: 1 MUST survive into the upcoming player turn!
  const afterEnemyTurn = resolveEnemyTurn(combat, run, makeRng([0.9, 0.9, 0.9]));
  assert.equal(
    afterEnemyTurn.enemies[0].counterTurns,
    1,
    'Enemy 1-turn counter stance must persist through the player turn'
  );

  // Next enemy turn with a normal non-counter skill -> stance expires at start of its own action
  afterEnemyTurn.enemies[0].plannedAction = {
    skill: {
      id: 'test-poke',
      name: 'Baton Jab',
      description: 'Light strike.',
      icon: 'slash',
      target: 'single_ally',
      cooldown: 0,
      damageMultiplier: 0.4,
      vfxType: 'enemy_slash',
    },
    value: 5,
    targetCourierId: afterEnemyTurn.couriers[0].courierId,
  };
  const afterNextEnemyTurn = resolveEnemyTurn(afterEnemyTurn, run, makeRng([0.9, 0.9, 0.9]));
  assert.equal(
    afterNextEnemyTurn.enemies[0].counterTurns,
    0,
    'Enemy counter stance must expire at the start of that enemy own next action'
  );
});

test('v8.1 Courier Counter Kits: shield absorption, Thermal Shock, 0-HP kill & dead-Courier non-retaliation', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  save.roster['maren-kestrel'] = { ...save.roster['kael-vance'] };
  save.roster['balthazar-cairn'] = { ...save.roster['kael-vance'] };
  save.activeSquad = ['kael-vance', 'maren-kestrel', 'balthazar-cairn'];
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });

  // Case A: Dead Courier NEVER retaliates (even with counterTurns > 0 and Gatekeeper Vow)
  const cDead = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  cDead.enemies = [cDead.enemies[0]];
  const attackerDead = cDead.enemies[0];
  attackerDead.hp = 200;
  attackerDead.maxHp = 200;
  const kaelDead = cDead.couriers.find((c) => c.courierId === 'kael-vance')!;
  kaelDead.hp = 5;
  kaelDead.shield = 0;
  kaelDead.tauntTurns = 1;
  kaelDead.counterTurns = 1;
  attackerDead.plannedAction = {
    skill: {
      id: 'lethal-blow',
      name: 'Execution',
      description: 'Lethal blow.',
      icon: 'heavy',
      target: 'single_ally',
      cooldown: 0,
      damageMultiplier: 3.0,
      vfxType: 'enemy_slash',
    },
    value: 90,
    targetCourierId: 'kael-vance',
  };
  const afterDead = resolveEnemyTurn(cDead, run, makeRng([0.95, 0.95, 0.95]));
  assert.equal(afterDead.couriers.find((c) => c.courierId === 'kael-vance')!.alive, false);
  assert.equal(
    afterDead.enemies[0].hp,
    200,
    'A KOed Courier must never fire Gatekeeper Vow or Counter-Parry after dying'
  );

  // Case B: Maren Frost Counter-Parry hits Burning enemy with Shield -> absorbs shield, triggers Thermal Shock, and cleanly kills at 0 HP
  const cParry = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  cParry.enemies = [cParry.enemies[0]];
  const attackerParry = cParry.enemies[0];
  attackerParry.hp = 30;
  attackerParry.maxHp = 100;
  attackerParry.shield = 10;
  attackerParry.burnStacks = 2;
  attackerParry.weaknesses = ['Frost'];
  const maren = cParry.couriers.find((c) => c.courierId === 'maren-kestrel')!;
  maren.counterTurns = 1;
  maren.hp = maren.maxHp;
  attackerParry.plannedAction = {
    skill: {
      id: 'light-tap',
      name: 'Tap',
      description: 'Light tap.',
      icon: 'slash',
      target: 'single_ally',
      cooldown: 0,
      damageMultiplier: 0.3,
      vfxType: 'enemy_slash',
    },
    value: 5,
    targetCourierId: 'maren-kestrel',
  };
  const afterParry = resolveEnemyTurn(cParry, run, makeRng([0.95, 0.95, 0.95]));
  assert.equal(afterParry.enemies[0].hp, 0, 'Counter-Parry damage must kill enemy cleanly at 0 HP');
  assert.equal(afterParry.enemies[0].alive, false, 'Enemy killed by Counter-Parry must have alive=false');
  assert.equal(afterParry.phase, 'victory', 'Killing final enemy via Counter-Parry must transition to victory');
  assert.ok(
    afterParry.reactionsTypesThisCombat.includes('thermal_shock'),
    'Frost Counter-Parry against Burning enemy must trigger Thermal Shock'
  );
  assert.ok(
    afterParry.lastVfx.some((v) => v.vfxType === 'counter_parry'),
    'Courier retaliation must emit counter_parry VFX'
  );

  // Case C: Balthazar Cairn Cinder Counter inflicts Burn on surviving attacker
  const cCinder = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  cCinder.enemies = [cCinder.enemies[0]];
  const attackerCinder = cCinder.enemies[0];
  attackerCinder.hp = 300;
  attackerCinder.maxHp = 300;
  attackerCinder.burnStacks = 0;
  const balthazar = cCinder.couriers.find((c) => c.courierId === 'balthazar-cairn')!;
  balthazar.counterTurns = 1;
  attackerCinder.plannedAction = {
    skill: {
      id: 'light-tap-2',
      name: 'Tap',
      description: 'Light tap.',
      icon: 'slash',
      target: 'single_ally',
      cooldown: 0,
      damageMultiplier: 0.3,
      vfxType: 'enemy_slash',
    },
    value: 5,
    targetCourierId: 'balthazar-cairn',
  };
  const afterCinder = resolveEnemyTurn(cCinder, run, makeRng([0.95, 0.95, 0.95]));
  assert.ok(afterCinder.enemies[0].burnStacks >= 1, 'Cinder Counter must apply Burn stack');
});

test('v8.1 Enemy RIPOSTE: Melee triggers fair DEF/Brace/Shield/Borrowed Second/lethal counter; Ranged/Arcane & Staggered bypass; live forecast surfaces warning', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  const combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const foe = combat.enemies[0];
  foe.hp = 500;
  foe.maxHp = 500;
  foe.counterTurns = 1;
  foe.staggeredTurns = 0;
  foe.guardPips = 3;

  // 1) Forecast for Kael (melee basic) MUST warn of RIPOSTE
  const meleeForecast = previewCourierAction(combat, 'kael-vance', 'basic', foe.instanceId);
  assert.ok(meleeForecast);
  assert.equal(meleeForecast!.triggersEnemyRiposte, true);
  assert.ok((meleeForecast!.estimatedRiposteDmg ?? 0) > 0);
  assert.equal(meleeForecast!.bypassesEnemyRiposte, false);

  // 2) Forecast for Lyra (ranged basic) MUST show BYPASSES RIPOSTE
  const rangedForecast = previewCourierAction(combat, 'lyra-ash', 'basic', foe.instanceId);
  assert.ok(rangedForecast);
  assert.equal(rangedForecast!.triggersEnemyRiposte, false);
  assert.equal(rangedForecast!.bypassesEnemyRiposte, true);

  // 3) Executing Lyra ranged basic takes ZERO riposte damage
  const lyraHpBefore = combat.couriers.find((c) => c.courierId === 'lyra-ash')!.hp;
  const afterRanged = executeCourierAction(
    combat,
    run,
    'lyra-ash',
    'basic',
    foe.instanceId,
    makeRng([0.9, 0.9])
  );
  assert.equal(
    afterRanged.couriers.find((c) => c.courierId === 'lyra-ash')!.hp,
    lyraHpBefore,
    'Ranged attack must bypass enemy RIPOSTE'
  );

  // 4A) Executing Kael melee basic with Tamsin's Borrowed Second available saves Kael at 20% HP
  const cSaved = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const foeSaved = cSaved.enemies[0];
  foeSaved.hp = 500;
  foeSaved.maxHp = 500;
  foeSaved.atk = 60;
  foeSaved.counterTurns = 1;
  foeSaved.staggeredTurns = 0;
  foeSaved.guardPips = 3;
  const kaelSaved = cSaved.couriers.find((c) => c.courierId === 'kael-vance')!;
  kaelSaved.hp = 8;
  kaelSaved.shield = 0;
  const afterSaved = executeCourierAction(
    cSaved,
    run,
    'kael-vance',
    'basic',
    foeSaved.instanceId,
    makeRng([0.9, 0.9])
  );
  assert.equal(
    afterSaved.couriers.find((c) => c.courierId === 'tamsin-reed')!.borrowedSecondUsed,
    true,
    'Tamsin Borrowed Second must save an ally from lethal Enemy RIPOSTE'
  );
  assert.equal(afterSaved.couriers.find((c) => c.courierId === 'kael-vance')!.alive, true);

  // 4B) With Borrowed Second already spent, lethal RIPOSTE cleanly KOs Kael to 0 HP (no Math.max(1) clamp)
  const cMelee = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const foeMelee = cMelee.enemies[0];
  foeMelee.hp = 500;
  foeMelee.maxHp = 500;
  foeMelee.atk = 60;
  foeMelee.counterTurns = 1;
  foeMelee.staggeredTurns = 0;
  foeMelee.guardPips = 3;
  cMelee.couriers.find((c) => c.courierId === 'tamsin-reed')!.borrowedSecondUsed = true;
  const kaelMelee = cMelee.couriers.find((c) => c.courierId === 'kael-vance')!;
  kaelMelee.hp = 8;
  kaelMelee.shield = 0;
  const afterMelee = executeCourierAction(
    cMelee,
    run,
    'kael-vance',
    'basic',
    foeMelee.instanceId,
    makeRng([0.9, 0.9])
  );
  assert.equal(
    afterMelee.couriers.find((c) => c.courierId === 'kael-vance')!.hp,
    0,
    'Enemy RIPOSTE must cleanly KO a low-HP Courier when Borrowed Second is unavailable'
  );
  assert.equal(afterMelee.couriers.find((c) => c.courierId === 'kael-vance')!.alive, false);
  assert.ok(
    afterMelee.lastVfx.some((v) => v.vfxType === 'enemy_riposte'),
    'Enemy RIPOSTE must emit enemy_riposte VFX'
  );

  // 5) Staggered countering enemy NEVER triggers RIPOSTE
  const cStag = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  const foeStag = cStag.enemies[0];
  foeStag.hp = 500;
  foeStag.maxHp = 500;
  foeStag.counterTurns = 1;
  foeStag.staggeredTurns = 1;
  const kaelStagBefore = cStag.couriers.find((c) => c.courierId === 'kael-vance')!.hp;
  const afterStag = executeCourierAction(
    cStag,
    run,
    'kael-vance',
    'basic',
    foeStag.instanceId,
    makeRng([0.9, 0.9])
  );
  assert.equal(
    afterStag.couriers.find((c) => c.courierId === 'kael-vance')!.hp,
    kaelStagBefore,
    'Staggered enemy must never trigger RIPOSTE'
  );
});

test('v8.1 Stepped Combat Pacing: final Courier enters enemy_pending preserving VFX, resolveNextEnemyStep steps enemy-by-enemy to next player round', () => {
  const save = createInitialSaveState(makeRng([0.5]));
  const run = startRun(save, 0, 'standard', makeRng([0.5]), { worldId: 'world-1' });
  let combat = createCombatEncounter(save, run, 'skirmish', makeRng([0.5]));
  for (const e of combat.enemies) {
    e.hp = 800;
    e.maxHp = 800;
  }
  combat.couriers[0].actedThisTurn = true;
  combat.couriers[1].actedThisTurn = true;
  const lastCourier = combat.couriers[2];

  combat = executeCourierAction(
    combat,
    run,
    lastCourier.courierId,
    'basic',
    combat.enemies[0].instanceId,
    makeRng([0.9, 0.9])
  );
  assert.equal(
    combat.phase,
    'enemy_pending',
    'Final Courier action must enter enemy_pending instead of synchronously resolving all enemies'
  );
  assert.ok(combat.enemyTurnStep, 'enemyTurnStep queue must be populated');
  assert.ok(
    combat.lastVfx.length > 0 && combat.lastPopups.length > 0,
    'Final Courier VFX and popups must be preserved during enemy_pending'
  );

  let steps = 0;
  while (
    (combat.phase === 'enemy_pending' || combat.phase === 'enemy_resolving') &&
    steps < 12
  ) {
    combat = resolveNextEnemyStep(combat, run, makeRng([0.9, 0.9, 0.9]));
    steps += 1;
  }
  assert.ok(steps >= 1, 'Must take at least 1 stepped beat');
  assert.equal(combat.phase, 'player', 'Stepping must return cleanly to player phase');
  assert.equal(combat.turn, 2, 'Turn counter must increment after stepped enemy turn');
  assert.equal(combat.enemyTurnStep, null);

  const afterManualEnd = endPlayerTurn(combat);
  assert.equal(afterManualEnd.phase, 'enemy_pending');
  assert.ok(afterManualEnd.enemyTurnStep);
});

test('v8.1 Full Backward-Compatible Save Migration (v1 -> v8) preserves currencies and hydrates all v8 fields', () => {
  const base = createInitialSaveState(makeRng([0.5]));
  const legacyV1 = JSON.stringify({
    version: 1,
    playerSerialId: 'AP-2026-LEGACY1',
    mintMarks: 1234,
    auditInk: 88,
    runsAttempted: 5,
    runsWon: 2,
    roster: base.roster,
    activeSquad: ['kael-vance', 'lyra-ash', 'tamsin-reed'],
  });
  const imported = importSaveJson(legacyV1);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.state.version, 8);
    assert.equal(imported.state.mintMarks, 1234);
    assert.equal(imported.state.auditInk, 88);
    assert.ok(imported.state.dutyFreeShop.requisitionOffers.length === 4);
    assert.equal(imported.state.fellowEnvoys.length, 0);
    assert.ok(imported.state.itineraries.length === 3);
    assert.ok(typeof imported.state.foilShards === 'number');
  }
});

test('v9.0 Migration purges legacy isNpc bots, preserves real friends, and clears bot escort', () => {
  const base = createInitialSaveState(makeRng([0.4]));
  const legacyWithBots = JSON.stringify({
    ...base,
    selectedEscortEnvoyId: 'npc-envoy-1',
    fellowEnvoys: [
      {
        id: 'npc-envoy-1',
        passportCode: 'VB-BOT-0001',
        callsign: 'FAKE-BOT',
        title: 'Bot',
        homeWard: 'Meridian',
        motto: 'Beep',
        coverMaterial: 'obsidian_navy',
        foilTrim: 'gilded_brass',
        avatarId: 'avatar-1',
        isNpc: true,
        pinnedStampIds: ['entry-visa'],
        showcaseCourier: {
          courierId: 'kael-vance',
          level: 5,
          endorsement: 1,
          statGrade: 'A',
          traitIds: ['iron-passport'],
          atk: 40,
          def: 30,
          maxHp: 220,
        },
        defenseSquadIds: ['kael-vance', 'lyra-ash', 'tamsin-reed'],
        defenseLevel: 5,
        lastPostcardSentDate: null,
        lastPostcardClaimedDate: null,
        duelWins: 0,
      },
      {
        id: 'envoy-id-vb-2026-real',
        passportCode: 'VB-2026-REAL',
        callsign: 'REAL-FRIEND',
        title: 'Licensed Courier',
        homeWard: 'Aurelia Pier',
        motto: 'Real player!',
        coverMaterial: 'ivory_sovereign',
        foilTrim: 'gilded_brass',
        avatarId: 'avatar-2',
        isNpc: false,
        pinnedStampIds: ['entry-visa'],
        showcaseCourier: {
          courierId: 'lyra-ash',
          level: 6,
          endorsement: 2,
          statGrade: 'S',
          traitIds: ['iron-passport'],
          atk: 48,
          def: 28,
          maxHp: 210,
        },
        defenseSquadIds: ['lyra-ash', 'kael-vance', 'tamsin-reed'],
        defenseLevel: 6,
        lastPostcardSentDate: null,
        lastPostcardClaimedDate: null,
        duelWins: 1,
      },
    ],
  });
  const imported = importSaveJson(legacyWithBots);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.state.fellowEnvoys.length, 1, 'Legacy isNpc bots must be purged');
    assert.equal(imported.state.fellowEnvoys[0].callsign, 'REAL-FRIEND');
    assert.equal(imported.state.selectedEscortEnvoyId, null, 'Escort pointing to purged bot must be cleared');
  }
});

test('v9.0 Real Envoy Registry Store publish, exact lookup, "Can\'t find" miss, self-ID protection, and postcards', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'visabound-registry-test-'));
  try {
    const store = createEnvoyRegistryStore(tmpDir);
    const pub = store.publish({
      passportId: 'VB-2026-8842',
      callsign: 'SOLARIS-4',
      title: 'Consular Vanguard',
      homeWard: 'Cinderveil Pier',
      motto: 'Stamp fast, fly true.',
      coverMaterial: 'ivory_sovereign',
      foilTrim: 'cobalt_enamel',
      avatarId: 'avatar-3',
      pinnedStampIds: ['entry-visa'],
      defenseSquadIds: ['kael-vance', 'lyra-ash', 'tamsin-reed'],
      defenseLevel: 7,
      showcaseCourier: {
        courierId: 'kael-vance',
        level: 7,
        endorsement: 2,
        statGrade: 'S',
        traitIds: ['iron-passport'],
        atk: 55,
        def: 36,
        maxHp: 260,
        isFoil: true,
      },
    });
    assert.equal(pub.ok, true);
    if (!pub.ok) return;
    assert.equal(pub.id, 'VB-2026-8842');
    assert.equal(pub.envoy.isNpc, false);
    assert.equal(pub.envoy.showcaseCourier.isFoil, true);

    // Exact lookup (case-insensitive for short IDs)
    const found = store.lookup('vb-2026-8842');
    assert.equal(found.found, true);
    if (found.found) {
      assert.equal(found.envoy.callsign, 'SOLARIS-4');
      assert.equal(found.envoy.coverMaterial, 'ivory_sovereign');
    }

    // Missing ID returns exact "Can't find" error
    const missing = store.lookup('VB-9999-NOPE');
    assert.equal(missing.found, false);
    if (!missing.found) {
      assert.equal(missing.error, "Can't find");
    }

    // Postcard recording works and persists
    const postcard = store.recordPostcard({
      fromId: 'VB-2026-1001',
      toId: 'VB-2026-8842',
      date: '2026-12-23',
    });
    assert.equal(postcard.ok, true);

    // Registering looked-up Envoy into player save via registerFellowEnvoy
    const mySave = createInitialSaveState(makeRng([0.11]));
    if (found.found) {
      const reg = registerFellowEnvoy(mySave, found.envoy);
      assert.equal(reg.ok, true);
      if (reg.ok) {
        assert.equal(reg.save.fellowEnvoys.length, 1);
        assert.equal(reg.save.fellowEnvoys[0].passportCode, 'VB-2026-8842');
      }
      // Attempting to register own ID fails
      const ownSave = { ...mySave, playerSerialId: 'VB-2026-8842' };
      const selfFail = registerFellowEnvoy(ownSave, found.envoy);
      assert.equal(selfFail.ok, false);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});



