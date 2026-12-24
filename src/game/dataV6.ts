import {
  CourierDef,
  ElementalReactionId,
  ElementType,
  MileageTierDef,
  PassportCoverTrim,
  WorldHazardDef,
  WorldId,
} from './types';

// ============================================================================
// 8 NEW FANTASY COURIERS (EXPANDING TOTAL ROSTER FROM 24 -> 32)
// ============================================================================

export const V6_COURIERS: CourierDef[] = [
  // WORLD I — MERIDIAN CONCOURSE (+2)
  {
    id: 'briar-vane',
    name: 'Briar Vane',
    title: 'Thorn-Ranger of the Outer Rails',
    serialCode: 'RTA-MRD-019',
    originWard: 'Ward I · Bramble Switchyard',
    originWorld: 'world-1',
    rarity: 4,
    role: 'Striker',
    element: 'Verdant',
    preferredRank: 2,
    baseHp: 98,
    baseAtk: 26,
    baseDef: 7,
    statWeights: { str: 15, vit: 11, res: 9, agi: 21, arc: 18, lck: 19 },
    portraitSeed: 601,
    innateTraitId: 'swift-auditor',
    specialAbility: {
      id: 'briar-nettle-volley',
      name: 'Bramble Relay',
      description: 'Venomous arrows deal +18% crit damage and prime Follow-Up Relay strikes.',
    },
    basic: {
      id: 'briar-basic',
      name: 'Thorn Shaft',
      descriptionTemplate: 'Loose a Verdant arrow for {dmg} damage (any rank) & apply 1 Venom.',
      briefSummary: 'Ranged Verdant hit + 1 Venom.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'ranged',
      damageMultiplier: 1.0,
      appliesVenom: 1,
      vfxType: 'verdant_arrow',
    },
    tacticals: [
      {
        id: 'briar-tac-1',
        name: 'Snare-Vine Volley',
        descriptionTemplate: 'Fire barbed arrows for {dmg} Verdant damage, 2 Venom, and Root 2t.',
        briefSummary: 'Verdant burst + 2 Venom + Root.',
        aetherCost: 1,
        target: 'single_enemy',
        rangeType: 'ranged',
        damageMultiplier: 1.48,
        appliesVenom: 2,
        appliesRoot: 2,
        guardBreakBonus: 1,
        vfxType: 'verdant_arrow',
      },
      {
        id: 'briar-tac-2',
        name: 'Briar Canopy Rain',
        descriptionTemplate: 'Shower all enemies for {dmg} Verdant damage and inflict 2 Venom.',
        briefSummary: 'AoE Verdant damage + 2 Venom.',
        aetherCost: 2,
        target: 'all_enemies',
        rangeType: 'ranged',
        damageMultiplier: 1.05,
        appliesVenom: 2,
        vfxType: 'verdant_aoe',
      },
    ],
    ultimates: [
      {
        id: 'briar-ult-1',
        name: 'Heart-Thorn Verdict',
        descriptionTemplate: 'Pierce a target for {dmg} Verdant damage, 3 Venom, Root 2t & +2 Guard Break.',
        briefSummary: 'Massive Verdant snipe + 3 Venom + Root.',
        aetherCost: 0,
        target: 'single_enemy',
        rangeType: 'ranged',
        damageMultiplier: 2.35,
        appliesVenom: 3,
        appliesRoot: 2,
        guardBreakBonus: 2,
        vfxType: 'verdant_arrow',
      },
      {
        id: 'briar-ult-2',
        name: 'Overgrown Quarantine',
        descriptionTemplate: 'Engulf all foes in living thorns for {dmg} Verdant AoE & 3 Venom.',
        briefSummary: 'Massive AoE Verdant + 3 Venom.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'ranged',
        damageMultiplier: 1.65,
        appliesVenom: 3,
        appliesRoot: 1,
        vfxType: 'verdant_aoe',
      },
    ],
  },
  {
    id: 'maren-kestrel',
    name: 'Maren Kestrel',
    title: 'Iron Counter-Warden',
    serialCode: 'RTA-MRD-020',
    originWard: 'Ward I · Brass Turnstile',
    originWorld: 'world-1',
    rarity: 3,
    role: 'Vanguard',
    element: 'Frost',
    preferredRank: 0,
    baseHp: 136,
    baseAtk: 17,
    baseDef: 15,
    statWeights: { str: 16, vit: 20, res: 19, agi: 12, arc: 10, lck: 11 },
    portraitSeed: 602,
    innateTraitId: 'vanguard-thorns',
    specialAbility: {
      id: 'maren-counter',
      name: 'Turnstile Riposte',
      description: 'Counter-Parry stance reflects Frost damage whenever Maren is attacked.',
    },
    basic: {
      id: 'maren-basic',
      name: 'Baton Shove',
      descriptionTemplate: 'Strike front foe for {dmg} Frost melee damage & Push 1 rank.',
      briefSummary: 'Frost melee + Push 1 rank.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'melee',
      damageMultiplier: 1.0,
      pushEnemy: 1,
      vfxType: 'vanguard_aegis',
    },
    tacticals: [
      {
        id: 'maren-tac-1',
        name: 'Iron Riposte Guard',
        descriptionTemplate: 'Grant squad {shield} Shield, Taunt 2t, and Counter-Parry 2t.',
        briefSummary: 'Squad Shield + Taunt + Counter.',
        aetherCost: 1,
        target: 'all_allies',
        rangeType: 'melee',
        shieldMultiplier: 1.65,
        grantsTaunt: 2,
        grantsCounter: 2,
        vfxType: 'frost_ward',
      },
      {
        id: 'maren-tac-2',
        name: 'Rime Ram',
        descriptionTemplate: 'Slam front foe for {dmg} Frost damage, Frost 2t & Push 1 rank.',
        briefSummary: 'Frost smash + Frost + Push.',
        aetherCost: 1,
        target: 'single_enemy',
        rangeType: 'melee',
        damageMultiplier: 1.35,
        appliesFrost: 2,
        pushEnemy: 1,
        vfxType: 'frost_lance',
      },
    ],
    ultimates: [
      {
        id: 'maren-ult-1',
        name: 'Bastion Lock-In',
        descriptionTemplate: 'Deal {dmg} Frost AoE, grant squad {shield} Shield & Counter-Parry 2t.',
        briefSummary: 'Frost AoE + Heavy Shield + Counter.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'melee',
        damageMultiplier: 1.2,
        shieldMultiplier: 2.1,
        grantsTaunt: 2,
        grantsCounter: 2,
        vfxType: 'frost_aoe',
      },
      {
        id: 'maren-ult-2',
        name: 'Permafrost Barricade',
        descriptionTemplate: 'Deal {dmg} Frost to front foe, +2 Guard Break & {shield} squad Shield.',
        briefSummary: 'Heavy Guard Break + Squad Shield.',
        aetherCost: 0,
        target: 'single_enemy',
        rangeType: 'melee',
        damageMultiplier: 1.85,
        shieldMultiplier: 1.8,
        guardBreakBonus: 2,
        appliesFrost: 2,
        vfxType: 'frost_lance',
      },
    ],
  },

  // WORLD II — AURELIA OF THE SUNKEN TIDES (+2)
  {
    id: 'nerissa-kelp',
    name: 'Nerissa Kelp',
    title: 'Tide-Kelp Apothecary',
    serialCode: 'RTA-AUR-021',
    originWard: 'Aurelia · Kelp Dispensary',
    originWorld: 'world-2',
    rarity: 4,
    role: 'Warden',
    element: 'Verdant',
    preferredRank: 2,
    baseHp: 112,
    baseAtk: 19,
    baseDef: 11,
    statWeights: { str: 9, vit: 16, res: 18, agi: 14, arc: 20, lck: 14 },
    portraitSeed: 603,
    innateTraitId: 'field-medic',
    specialAbility: {
      id: 'nerissa-salve',
      name: 'Brine-Root Tonic',
      description: 'Healing skills also soothe Audit Stress and cleanse ally Burn/Bleed.',
    },
    basic: {
      id: 'nerissa-basic',
      name: 'Sea-Nettle Dart',
      descriptionTemplate: 'Cast a Verdant toxin dart for {dmg} damage (any rank) & 1 Venom.',
      briefSummary: 'Ranged Verdant + 1 Venom.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'arcane',
      damageMultiplier: 0.95,
      appliesVenom: 1,
      vfxType: 'verdant_thorn',
    },
    tacticals: [
      {
        id: 'nerissa-tac-1',
        name: 'Kelp-Balm Tide',
        descriptionTemplate: 'Restore {heal} HP to all allies, Cleanse debuffs & soothe -16 Stress.',
        briefSummary: 'Squad Heal + Cleanse + Stress Relief.',
        aetherCost: 1,
        target: 'all_allies',
        rangeType: 'arcane',
        healMultiplier: 1.45,
        cleanseAllies: true,
        stressHeal: 16,
        vfxType: 'warden_heal',
      },
      {
        id: 'nerissa-tac-2',
        name: 'Undertow Snare',
        descriptionTemplate: 'Bind foe for {dmg} Verdant damage, 2 Venom, Root 2t & Pull 1 rank.',
        briefSummary: 'Verdant Pull + Root + 2 Venom.',
        aetherCost: 1,
        target: 'single_enemy',
        rangeType: 'arcane',
        damageMultiplier: 1.25,
        appliesVenom: 2,
        appliesRoot: 2,
        pullEnemy: 1,
        vfxType: 'verdant_thorn',
      },
    ],
    ultimates: [
      {
        id: 'nerissa-ult-1',
        name: 'Abyssal Bloom Revival',
        descriptionTemplate: 'Revive downed allies, heal squad for {heal} HP, Cleanse & soothe -28 Stress.',
        briefSummary: 'Revive + Full Squad Heal + Cleanse.',
        aetherCost: 0,
        target: 'all_allies',
        rangeType: 'arcane',
        healMultiplier: 2.25,
        revivesAlly: true,
        cleanseAllies: true,
        stressHeal: 28,
        vfxType: 'warden_heal',
      },
      {
        id: 'nerissa-ult-2',
        name: 'Coral-Spore Surge',
        descriptionTemplate: 'Deal {dmg} Verdant AoE (2 Venom) and heal squad for {heal} HP.',
        briefSummary: 'AoE Venom + Squad Heal.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.35,
        healMultiplier: 1.5,
        appliesVenom: 2,
        vfxType: 'verdant_aoe',
      },
    ],
  },
  {
    id: 'calder-vane',
    name: 'Calder Vane',
    title: 'Tideclock Duelist',
    serialCode: 'RTA-AUR-022',
    originWard: 'Aurelia · Chronometer Pier',
    originWorld: 'world-2',
    rarity: 5,
    role: 'Striker',
    element: 'Chrono',
    preferredRank: 1,
    baseHp: 108,
    baseAtk: 28,
    baseDef: 9,
    statWeights: { str: 17, vit: 13, res: 12, agi: 23, arc: 19, lck: 21 },
    portraitSeed: 604,
    innateTraitId: 'chrono-frugal',
    specialAbility: {
      id: 'calder-echo-blade',
      name: 'Second-Hand Cadence',
      description: 'Chrono catalyst strikes trigger Temporal Echo & charge Ult rapidly.',
    },
    basic: {
      id: 'calder-basic',
      name: 'Pendulum Slash',
      descriptionTemplate: 'Slice for {dmg} Chrono damage & gain +12% Ult gauge.',
      briefSummary: 'Chrono strike + extra Ult.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'melee',
      damageMultiplier: 1.05,
      grantsUlt: 12,
      vfxType: 'chrono_slash',
    },
    tacticals: [
      {
        id: 'calder-tac-1',
        name: 'Tide-Slip Riposte',
        descriptionTemplate: 'Strike any rank for {dmg} Chrono damage, Pull 1 rank & +1 Aether.',
        briefSummary: 'Chrono Pull + +1 Aether.',
        aetherCost: 1,
        target: 'single_enemy',
        rangeType: 'ranged',
        damageMultiplier: 1.5,
        pullEnemy: 1,
        grantsAether: 1,
        vfxType: 'chrono_slash',
      },
      {
        id: 'calder-tac-2',
        name: 'Chrono Cascade',
        descriptionTemplate: 'Slash all foes for {dmg} Chrono damage & Mark targets 2t.',
        briefSummary: 'AoE Chrono + Mark.',
        aetherCost: 2,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.18,
        appliesMark: 2,
        vfxType: 'chrono_aoe',
      },
    ],
    ultimates: [
      {
        id: 'calder-ult-1',
        name: 'Zero-Hour Execution',
        descriptionTemplate: 'Unleash {dmg} Chrono damage (any rank), +2 Guard Break & +1 Aether.',
        briefSummary: 'Massive Chrono finisher + Guard Break.',
        aetherCost: 0,
        target: 'single_enemy',
        rangeType: 'ranged',
        damageMultiplier: 2.55,
        guardBreakBonus: 2,
        grantsAether: 1,
        vfxType: 'chrono_slash',
      },
      {
        id: 'calder-ult-2',
        name: 'Sovereign Time-Slip',
        descriptionTemplate: 'Deal {dmg} Chrono AoE and refund +2 Aether to the squad pool.',
        briefSummary: 'AoE Chrono + +2 Aether.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.75,
        grantsAether: 2,
        vfxType: 'chrono_aoe',
      },
    ],
  },

  // WORLD III — CINDERVEIL CALDERA (+2)
  {
    id: 'vespa-ash',
    name: 'Vespa Ashbloom',
    title: 'Ember-Bramble Alchemist',
    serialCode: 'RTA-CND-023',
    originWard: 'Cinderveil · Spore Kiln',
    originWorld: 'world-3',
    rarity: 4,
    role: 'Arcanist',
    element: 'Verdant',
    preferredRank: 2,
    baseHp: 96,
    baseAtk: 27,
    baseDef: 6,
    statWeights: { str: 8, vit: 11, res: 11, agi: 16, arc: 23, lck: 17 },
    portraitSeed: 605,
    innateTraitId: 'thermal-conductor',
    specialAbility: {
      id: 'vespa-wildfire-primer',
      name: 'Pyre-Spore Flask',
      description: 'Specializes in priming Venom so Cinder allies detonate massive Wildfire bursts.',
    },
    basic: {
      id: 'vespa-basic',
      name: 'Spore Vial',
      descriptionTemplate: 'Lob an alchemical vial for {dmg} Verdant arcane damage & 1 Venom.',
      briefSummary: 'Arcane Verdant + 1 Venom.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'arcane',
      damageMultiplier: 1.0,
      appliesVenom: 1,
      vfxType: 'verdant_thorn',
    },
    tacticals: [
      {
        id: 'vespa-tac-1',
        name: 'Caldera Spore-Cloud',
        descriptionTemplate: 'Douse all enemies for {dmg} Verdant damage, 2 Venom & 1 Burn.',
        briefSummary: 'AoE Venom + Burn combo primer.',
        aetherCost: 1,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 0.95,
        appliesVenom: 2,
        appliesBurn: 1,
        vfxType: 'verdant_aoe',
      },
      {
        id: 'vespa-tac-2',
        name: 'Cinder-Root Catalyst',
        descriptionTemplate: 'Detonate toxin on target for {dmg} Verdant damage, 2 Venom & Push 1.',
        briefSummary: 'Verdant burst + 2 Venom + Push.',
        aetherCost: 1,
        target: 'single_enemy',
        rangeType: 'arcane',
        damageMultiplier: 1.5,
        appliesVenom: 2,
        pushEnemy: 1,
        vfxType: 'verdant_thorn',
      },
    ],
    ultimates: [
      {
        id: 'vespa-ult-1',
        name: 'Ash-Garden Cataclysm',
        descriptionTemplate: 'Engulf all foes for {dmg} Verdant AoE, 3 Venom & 2 Burn.',
        briefSummary: 'Massive AoE Venom + Burn.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.75,
        appliesVenom: 3,
        appliesBurn: 2,
        vfxType: 'verdant_aoe',
      },
      {
        id: 'vespa-ult-2',
        name: 'Brimstone Briarpatch',
        descriptionTemplate: 'Crush one foe for {dmg} Verdant damage, Root 2t & 4 Venom.',
        briefSummary: 'Huge Verdant nuke + 4 Venom.',
        aetherCost: 0,
        target: 'single_enemy',
        rangeType: 'arcane',
        damageMultiplier: 2.45,
        appliesVenom: 4,
        appliesRoot: 2,
        vfxType: 'verdant_thorn',
      },
    ],
  },
  {
    id: 'torin-bastion',
    name: 'Torin Crucible',
    title: 'Obsidian Forge Juggernaut',
    serialCode: 'RTA-CND-024',
    originWard: 'Cinderveil · Magma Lock',
    originWorld: 'world-3',
    rarity: 5,
    role: 'Vanguard',
    element: 'Cinder',
    preferredRank: 0,
    baseHp: 158,
    baseAtk: 21,
    baseDef: 18,
    statWeights: { str: 20, vit: 23, res: 21, agi: 9, arc: 14, lck: 12 },
    portraitSeed: 606,
    innateTraitId: 'iron-ledger',
    specialAbility: {
      id: 'torin-anvil',
      name: 'Slag-Iron Counter',
      description: 'Heavy Cinder plating turns enemy melee hits into fiery retaliation.',
    },
    basic: {
      id: 'torin-basic',
      name: 'Anvil Crush',
      descriptionTemplate: 'Smash front foe for {dmg} Cinder melee damage, 1 Burn & Push 1.',
      briefSummary: 'Cinder melee + Burn + Push.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'melee',
      damageMultiplier: 1.05,
      appliesBurn: 1,
      pushEnemy: 1,
      vfxType: 'cinder_bolt',
    },
    tacticals: [
      {
        id: 'torin-tac-1',
        name: 'Crucible Bulwark',
        descriptionTemplate: 'Grant squad {shield} Shield, Taunt 2t & Counter-Parry 2t.',
        briefSummary: 'Heavy Squad Shield + Taunt + Counter.',
        aetherCost: 1,
        target: 'all_allies',
        rangeType: 'melee',
        shieldMultiplier: 1.95,
        grantsTaunt: 2,
        grantsCounter: 2,
        vfxType: 'vanguard_aegis',
      },
      {
        id: 'torin-tac-2',
        name: 'Magma Shoulder-Charge',
        descriptionTemplate: 'Slam front foe for {dmg} Cinder damage, 2 Burn & Push 2 ranks.',
        briefSummary: 'Cinder charge + 2 Burn + Push 2.',
        aetherCost: 2,
        target: 'single_enemy',
        rangeType: 'melee',
        damageMultiplier: 1.65,
        appliesBurn: 2,
        pushEnemy: 2,
        guardBreakBonus: 1,
        vfxType: 'cinder_bolt',
      },
    ],
    ultimates: [
      {
        id: 'torin-ult-1',
        name: 'Caldera Rampart',
        descriptionTemplate: 'Scorch all foes for {dmg} Cinder AoE (2 Burn) & grant {shield} squad Shield.',
        briefSummary: 'Cinder AoE + Massive Shield.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'melee',
        damageMultiplier: 1.45,
        shieldMultiplier: 2.3,
        appliesBurn: 2,
        grantsTaunt: 2,
        vfxType: 'cinder_aoe',
      },
      {
        id: 'torin-ult-2',
        name: 'Molten Verdict',
        descriptionTemplate: 'Shatter front foe for {dmg} Cinder damage, +2 Guard Break & 3 Burn.',
        briefSummary: 'Heavy Cinder shatter + 3 Burn.',
        aetherCost: 0,
        target: 'single_enemy',
        rangeType: 'melee',
        damageMultiplier: 2.35,
        appliesBurn: 3,
        guardBreakBonus: 2,
        vfxType: 'cinder_bolt',
      },
    ],
  },

  // WORLD IV — SYLVANGLASS CANOPY (+2)
  {
    id: 'rowan-bough',
    name: 'Rowan Heartwood',
    title: 'Living-Bramble Sentinel',
    serialCode: 'RTA-SYL-025',
    originWard: 'Sylvanglass · Rootbell Nave',
    originWorld: 'world-4',
    rarity: 5,
    role: 'Vanguard',
    element: 'Verdant',
    preferredRank: 0,
    baseHp: 152,
    baseAtk: 20,
    baseDef: 17,
    statWeights: { str: 18, vit: 22, res: 21, agi: 11, arc: 18, lck: 13 },
    portraitSeed: 607,
    innateTraitId: 'fortified-spine',
    specialAbility: {
      id: 'rowan-briar-sprite',
      name: 'Heartwood Companion',
      description: 'Summons living Briar-Wisps that auto-fire Verdant thorns each turn.',
    },
    basic: {
      id: 'rowan-basic',
      name: 'Root-Maul',
      descriptionTemplate: 'Strike front foe for {dmg} Verdant melee damage & 1 Venom.',
      briefSummary: 'Verdant melee + 1 Venom.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'melee',
      damageMultiplier: 1.0,
      appliesVenom: 1,
      vfxType: 'verdant_thorn',
    },
    tacticals: [
      {
        id: 'rowan-tac-1',
        name: 'Summon Briar-Wisp',
        descriptionTemplate: 'Deploy 2 Living Briar-Wisp charges & grant squad {shield} Shield.',
        briefSummary: 'Deploy 2 Auto-Wisps + Shield.',
        aetherCost: 1,
        target: 'all_allies',
        rangeType: 'arcane',
        shieldMultiplier: 1.6,
        deployTurret: 2,
        grantsTaunt: 2,
        vfxType: 'verdant_aoe',
      },
      {
        id: 'rowan-tac-2',
        name: 'Strangle-Root Grip',
        descriptionTemplate: 'Bind foe for {dmg} Verdant damage, Pull 1 rank, Root 2t & 2 Venom.',
        briefSummary: 'Verdant Pull + Root + 2 Venom.',
        aetherCost: 1,
        target: 'single_enemy',
        rangeType: 'melee',
        damageMultiplier: 1.4,
        pullEnemy: 1,
        appliesRoot: 2,
        appliesVenom: 2,
        vfxType: 'verdant_thorn',
      },
    ],
    ultimates: [
      {
        id: 'rowan-ult-1',
        name: 'Cathedral of Roots',
        descriptionTemplate: 'Deal {dmg} Verdant AoE (Root 2t, 2 Venom), deploy 2 Wisps & {shield} Shield.',
        briefSummary: 'AoE Root + 2 Auto-Wisps + Shield.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.5,
        shieldMultiplier: 2.0,
        deployTurret: 2,
        appliesRoot: 2,
        appliesVenom: 2,
        vfxType: 'verdant_aoe',
      },
      {
        id: 'rowan-ult-2',
        name: 'Elder Thorn Aegis',
        descriptionTemplate: 'Grant squad {shield} Shield, heal {heal} HP & Counter-Parry 2t.',
        briefSummary: 'Mega Shield + Heal + Counter.',
        aetherCost: 0,
        target: 'all_allies',
        rangeType: 'arcane',
        shieldMultiplier: 2.4,
        healMultiplier: 1.4,
        grantsCounter: 2,
        grantsTaunt: 2,
        vfxType: 'warden_heal',
      },
    ],
  },
  {
    id: 'seraph-lume',
    name: 'Seraphine Lume',
    title: 'Canopy Sovereign Envoy',
    serialCode: 'RTA-SYL-026',
    originWard: 'Sylvanglass · Starlight Spire',
    originWorld: 'world-4',
    rarity: 5,
    role: 'Arcanist',
    element: 'Verdant',
    preferredRank: 2,
    baseHp: 106,
    baseAtk: 30,
    baseDef: 8,
    statWeights: { str: 9, vit: 13, res: 14, agi: 18, arc: 24, lck: 20 },
    portraitSeed: 608,
    innateTraitId: 'ultimate-overdrive',
    specialAbility: {
      id: 'seraph-lume-prism',
      name: 'Emerald Refraction',
      description: 'Verdant spells refract through Frost & Venom to trigger explosive reactions.',
    },
    basic: {
      id: 'seraph-lume-basic',
      name: 'Prism Thorn',
      descriptionTemplate: 'Cast a Verdant crystal bolt for {dmg} damage (any rank) & 1 Venom.',
      briefSummary: 'Arcane Verdant + 1 Venom.',
      aetherCost: 0,
      target: 'single_enemy',
      rangeType: 'arcane',
      damageMultiplier: 1.05,
      appliesVenom: 1,
      vfxType: 'verdant_arrow',
    },
    tacticals: [
      {
        id: 'seraph-lume-tac-1',
        name: 'Emerald Bloom Decree',
        descriptionTemplate: 'Blast all enemies for {dmg} Verdant damage, 2 Venom & +1 Guard Break.',
        briefSummary: 'AoE Verdant + 2 Venom + Guard Break.',
        aetherCost: 1,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.12,
        appliesVenom: 2,
        guardBreakBonus: 1,
        vfxType: 'verdant_aoe',
      },
      {
        id: 'seraph-lume-tac-2',
        name: 'Starlight Briar Lance',
        descriptionTemplate: 'Lance a target for {dmg} Verdant damage, Root 2t & 3 Venom.',
        briefSummary: 'High Verdant snipe + Root + 3 Venom.',
        aetherCost: 2,
        target: 'single_enemy',
        rangeType: 'arcane',
        damageMultiplier: 1.8,
        appliesRoot: 2,
        appliesVenom: 3,
        vfxType: 'verdant_arrow',
      },
    ],
    ultimates: [
      {
        id: 'seraph-lume-ult-1',
        name: 'Crown of Sylvanglass',
        descriptionTemplate: 'Unleash {dmg} Verdant AoE, 3 Venom, Root 2t & +2 Guard Break.',
        briefSummary: 'Colossal AoE Verdant + Root + Guard Break.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.95,
        appliesVenom: 3,
        appliesRoot: 2,
        guardBreakBonus: 2,
        vfxType: 'verdant_aoe',
      },
      {
        id: 'seraph-lume-ult-2',
        name: 'Glass-Bough Renewal',
        descriptionTemplate: 'Deal {dmg} Verdant AoE, heal squad for {heal} HP & grant +1 Aether.',
        briefSummary: 'Verdant AoE + Squad Heal + Aether.',
        aetherCost: 0,
        target: 'all_enemies',
        rangeType: 'arcane',
        damageMultiplier: 1.55,
        healMultiplier: 1.5,
        grantsAether: 1,
        appliesVenom: 2,
        vfxType: 'verdant_aoe',
      },
    ],
  },
];

// ============================================================================
// 4-ELEMENT TACTICAL ADVANTAGE & REACTION MATRIX (FOR ENGINE + SYNERGY MANUAL)
// ============================================================================

export const ELEMENT_META: Record<
  ElementType,
  {
    label: string;
    colorHex: string;
    badgeBg: string;
    beats: ElementType | 'Bosses (+15%)';
    resistedBy: ElementType | 'None';
    statusName: string;
    roleNote: string;
  }
> = {
  Cinder: {
    label: 'Cinder',
    colorHex: '#EA580C',
    badgeBg: 'bg-orange-950/85 border-orange-400/70 text-orange-200',
    beats: 'Verdant',
    resistedBy: 'Frost',
    statusName: 'Burn (DoT)',
    roleNote: 'Ignites Wildfire Detonation on Venom targets.',
  },
  Verdant: {
    label: 'Verdant',
    colorHex: '#10B981',
    badgeBg: 'bg-emerald-950/85 border-emerald-400/70 text-emerald-200',
    beats: 'Frost',
    resistedBy: 'Cinder',
    statusName: 'Venom & Root',
    roleNote: 'Triggers Permafrost Root against Frost targets.',
  },
  Frost: {
    label: 'Frost',
    colorHex: '#38BDF8',
    badgeBg: 'bg-sky-950/85 border-sky-400/70 text-sky-200',
    beats: 'Cinder',
    resistedBy: 'Verdant',
    statusName: 'Frost (-20% Enemy DMG)',
    roleNote: 'Shatters Burning foes with Thermal Shock.',
  },
  Chrono: {
    label: 'Chrono',
    colorHex: '#E2C275',
    badgeBg: 'bg-amber-950/85 border-amber-400/70 text-amber-200',
    beats: 'Bosses (+15%)',
    resistedBy: 'None',
    statusName: 'Mark & Echo Catalyst',
    roleNote: 'Triggers Temporal Echo on ANY Burn/Frost/Venom foe.',
  },
};

export interface ReactionMetaDef {
  id: ElementalReactionId;
  name: string;
  triggerFormula: string;
  effectSummary: string;
  accentHex: string;
  badgeClass: string;
}

export const ELEMENTAL_REACTIONS: ReactionMetaDef[] = [
  {
    id: 'thermal_shock',
    name: 'Thermal Shock',
    triggerFormula: 'Frost hits Burning enemy',
    effectSummary: 'Consumes Burn for massive single-target shatter burst & +1 Guard Break.',
    accentHex: '#38BDF8',
    badgeClass: 'bg-sky-900/90 border-sky-300 text-sky-100',
  },
  {
    id: 'wildfire_detonation',
    name: 'Wildfire Detonation',
    triggerFormula: 'Cinder hits Venomed enemy',
    effectSummary: 'Ignites Venom stacks into an explosive AoE Cinder splash across all foes.',
    accentHex: '#F97316',
    badgeClass: 'bg-orange-900/90 border-orange-300 text-orange-100',
  },
  {
    id: 'permafrost_root',
    name: 'Permafrost Root',
    triggerFormula: 'Verdant hits Frosted enemy',
    effectSummary: 'Bonus Verdant burst, Roots target in rank for 2t, and strips -1 Guard Pip.',
    accentHex: '#10B981',
    badgeClass: 'bg-emerald-900/90 border-emerald-300 text-emerald-100',
  },
  {
    id: 'temporal_echo',
    name: 'Temporal Echo',
    triggerFormula: 'Chrono hits Burn / Frost / Venom enemy',
    effectSummary: 'Re-ticks status at 65% power + grants caster +15% Ult & +1 Aether (1/turn).',
    accentHex: '#E2C275',
    badgeClass: 'bg-amber-900/90 border-amber-300 text-amber-100',
  },
];

export const REACTION_MAP: Record<ElementalReactionId, ReactionMetaDef> = Object.fromEntries(
  ELEMENTAL_REACTIONS.map((r) => [r.id, r])
) as Record<ElementalReactionId, ReactionMetaDef>;

// ============================================================================
// WORLD BATTLEFIELD RANK HAZARDS
// ============================================================================

export const WORLD_RANK_HAZARDS: Record<WorldId, WorldHazardDef> = {
  'world-1': {
    id: 'live-brass-rail',
    worldId: 'world-1',
    name: 'Live Brass Rail',
    shortTag: '⚡ LIVE RAIL',
    description: 'Pushing or pulling a foe onto this tile shocks them for bonus DMG & -1 Guard.',
    accentHex: '#E2C275',
    bonusDamage: 24,
    extraGuardBreak: 1,
  },
  'world-2': {
    id: 'tidal-geyser',
    worldId: 'world-2',
    name: 'Tidal Geyser',
    shortTag: '❄ GEYSER',
    description: 'Shifting a foe onto this tile blasts them with icy spray (DMG + 2t Frost).',
    accentHex: '#38BDF8',
    bonusDamage: 22,
    appliesFrost: 2,
  },
  'world-3': {
    id: 'magma-vent',
    worldId: 'world-3',
    name: 'Magma Vent',
    shortTag: '🔥 MAGMA',
    description: 'Shifting a foe onto this tile sears them with molten slag (DMG + 2 Burn).',
    accentHex: '#F97316',
    bonusDamage: 26,
    appliesBurn: 2,
  },
  'world-4': {
    id: 'thorn-briar',
    worldId: 'world-4',
    name: 'Thorn Briar',
    shortTag: '🌿 BRIAR',
    description: 'Shifting a foe onto this tile tangles them in toxic thorns (DMG + 2 Venom).',
    accentHex: '#10B981',
    bonusDamage: 24,
    appliesVenom: 2,
  },
};

// ============================================================================
// STORY PROLOGUE, WORLD TOUCHDOWN CAPTIONS, BOSS BANTER & CAMPFIRE STORIES
// ============================================================================

export interface PrologueBeatDef {
  step: number;
  kicker: string;
  title: string;
  caption: string;
  focalTransform: string; // CSS transform panning across the painted Vael atlas
}

export const PROLOGUE_BEATS: PrologueBeatDef[] = [
  {
    step: 1,
    kicker: 'PROLOGUE I · THE SHATTERING OF VAEL',
    title: 'Four Realms Adrift in the Storm',
    caption:
      'When the Great Meridian cracked, the realm of Vael fractured into four drifting elemental Worlds—severed by tempests that erase memory and compass alike.',
    focalTransform: 'scale(1.06) translate(0%, 0%)',
  },
  {
    step: 2,
    kicker: 'PROLOGUE II · THE REALM TRANSIT AUTHORITY',
    title: 'The Brass-Bound Visabound',
    caption:
      'Only one relic anchors a traveler across the border gates: the gilded Visabound passport, stamped with living visa ink by the Realm Transit Authority.',
    focalTransform: 'scale(1.22) translate(8%, 6%)',
  },
  {
    step: 3,
    kicker: 'PROLOGUE III · THE ROGUE SOVEREIGNS',
    title: 'Quarantine of the Master Visas',
    caption:
      'Four World Sovereigns seized the Master Visas and raised iron blockades—trapping Meridian, Aurelia, Cinderveil, and Sylvanglass in isolation.',
    focalTransform: 'scale(1.24) translate(-8%, -5%)',
  },
  {
    step: 4,
    kicker: 'PROLOGUE IV · YOUR COURIER OATH',
    title: 'Stamp Your Pass. Reconnect the Worlds.',
    caption:
      'Assemble your 3-Courier squad, board the Consular Sky-Galleon, breach each Sovereign’s blockade, and restore transit across all four Worlds.',
    focalTransform: 'scale(1.1) translate(0%, -2%)',
  },
];

export const WORLD_TOUCHDOWN_LORE: Record<
  WorldId,
  { headline: string; caption: string; gateCode: string }
> = {
  'world-1': {
    gateCode: 'MRD-01',
    headline: 'Touchdown · Meridian Concourse',
    caption:
      'Steam whistles echo across brass viaducts. Clear customs patrols and topple the Sovereign Stamp at the Spire.',
  },
  'world-2': {
    gateCode: 'AUR-02',
    headline: 'Touchdown · Aurelia of the Sunken Tides',
    caption:
      'Salt mist hangs over drowned coral aqueducts. Watch for tidal frost traps as you chart a course toward Veyra’s Basilica.',
  },
  'world-3': {
    gateCode: 'CND-03',
    headline: 'Touchdown · Cinderveil Caldera',
    caption:
      'Ash drifts over molten bridges and obsidian tollhouses. Brace for scorching heat before facing Malakor’s Hearth.',
  },
  'world-4': {
    gateCode: 'SYL-04',
    headline: 'Touchdown · Sylvanglass Canopy',
    caption:
      'Starlight refracts through stained-glass boughs. Navigate venomous briars to challenge Aurelius at the Starlight Spire.',
  },
};

export const BOSS_BANTER: Record<
  string,
  { intro: string; phase2: string }
> = {
  'boss-ward-5': {
    intro: '“Unstamped couriers! Your transit charter ends beneath my iron seal!”',
    phase2: '“Insolent! Witness the Sovereign Decree—SEAL THE ENTIRE CONCOURSE!”',
  },
  boss_aurelia_leviathan: {
    intro: '“No brass airship crosses my tides without paying tribute to the deep.”',
    phase2: '“The abyss awakens! Drown beneath the Tide-Crown’s wrath!”',
  },
  boss_cinderveil_colossus: {
    intro: '“Your little paper passport will turn to cinders in my furnace!”',
    phase2: '“THE HEARTH IGNITES! Let molten iron judge your oath!”',
  },
  boss_sylvanglass_arbiter: {
    intro: '“Every leaf and prism obeys the Quarantine. Turn back, travelers.”',
    phase2: '“Shatter the glass! Behold the true radiance of Sylvanglass!”',
  },
  default: {
    intro: '“Halt! Present your Master Visa or face border confiscation!”',
    phase2: '“Enough restraint—quarantine protocols at maximum authority!”',
  },
};

export const SANCTUARY_CAMPFIRE_STORIES: {
  speakerA: string;
  lineA: string;
  lineB: string;
}[] = [
  {
    speakerA: 'Campfire Watch',
    lineA: '“Pass the brass kettle—my boots still smell like customs ash from the last viaduct.”',
    lineB: '“Keep your passport dry and your halberd sharp. Tomorrow we break the blockade together.”',
  },
  {
    speakerA: 'Quiet Rest',
    lineA: '“Do you ever wonder what Vael looked like before the Meridian cracked?”',
    lineB: '“We don’t have to wonder forever. Every Visa we reclaim brings the bridges back.”',
  },
  {
    speakerA: 'Gear Inspection',
    lineA: '“Your Elemental timing saved my skin back there—next breach, signal me for the Relay.”',
    lineB: '“Deal. Watch the hazard tiles and I’ll keep your flanks covered.”',
  },
  {
    speakerA: 'Lantern Vigil',
    lineA: '“Four Sovereigns, four Master Visas... and one stubborn Consular Sky-Galleon.”',
    lineB: '“That galleon has sailed us through worse storms than this. Get some rest.”',
  },
];

// ============================================================================
// 20-TIER COURIER CAREER MILEAGE PASS (PERMANENT META-PROGRESSION)
// ============================================================================

export const PASSPORT_TRIM_META: Record<
  PassportCoverTrim,
  { name: string; borderHex: string; accentHex: string; subtitle: string }
> = {
  gilded_brass: {
    name: 'Gilded Brass Standard',
    borderHex: '#C8A24A',
    accentHex: '#E2C275',
    subtitle: 'Classic Realm Transit Authority gold foil',
  },
  cobalt_enamel: {
    name: 'Aurelia Cobalt Enamel',
    borderHex: '#38BDF8',
    accentHex: '#7DD3FC',
    subtitle: 'Deep sea-glass enamel inlay trim',
  },
  crimson_velvet: {
    name: 'Cinderveil Sovereign Crimson',
    borderHex: '#EA580C',
    accentHex: '#FDBA74',
    subtitle: 'Forged ember-red ambassador binding',
  },
  emerald_sylvanglass: {
    name: 'Sylvanglass Starlight Prism',
    borderHex: '#10B981',
    accentHex: '#6EE7B7',
    subtitle: 'Master Envoy cathedral emerald trim',
  },
};

export const MILEAGE_TIERS: MileageTierDef[] = [
  { tier: 1, xpRequired: 100, title: 'Rookie Stamp', rewardLabel: '+120 Mint Marks', reward: { marks: 120 } },
  { tier: 2, xpRequired: 240, title: 'Customs Regular', rewardLabel: '+25 Audit Ink', reward: { ink: 25 } },
  { tier: 3, xpRequired: 400, title: 'Field Manual Issue', rewardLabel: '+3 Field Manuals', reward: { manuals: 3 } },
  { tier: 4, xpRequired: 580, title: 'Boarding Stipend', rewardLabel: '+160 Mint Marks', reward: { marks: 160 } },
  { tier: 5, xpRequired: 780, title: '4★ Boarding Ticket', rewardLabel: '+2 Vault Vouchers', reward: { vouchers: 2 } },
  { tier: 6, xpRequired: 1000, title: 'Aurelia Enamel Trim', rewardLabel: 'Cobalt Enamel Cover + 120 Marks', reward: { trim: 'cobalt_enamel', marks: 120 } },
  { tier: 7, xpRequired: 1250, title: 'Ink Allotment', rewardLabel: '+40 Audit Ink', reward: { ink: 40 } },
  { tier: 8, xpRequired: 1520, title: 'Tactical Drill Pack', rewardLabel: '+4 Field Manuals', reward: { manuals: 4 } },
  { tier: 9, xpRequired: 1820, title: 'Diplomatic Bonus', rewardLabel: '+220 Mint Marks', reward: { marks: 220 } },
  { tier: 10, xpRequired: 2150, title: 'Consular Boarding Pass', rewardLabel: '+3 Vault Vouchers + 150 Marks', reward: { vouchers: 3, marks: 150 } },
  { tier: 11, xpRequired: 2500, title: 'Master Audit Ink', rewardLabel: '+55 Audit Ink', reward: { ink: 55 } },
  { tier: 12, xpRequired: 2880, title: 'Cinderveil Velvet Trim', rewardLabel: 'Crimson Velvet Cover + 180 Marks', reward: { trim: 'crimson_velvet', marks: 180 } },
  { tier: 13, xpRequired: 3300, title: 'Veteran Drills', rewardLabel: '+5 Field Manuals', reward: { manuals: 5 } },
  { tier: 14, xpRequired: 3750, title: 'Embassy Treasury', rewardLabel: '+280 Mint Marks', reward: { marks: 280 } },
  { tier: 15, xpRequired: 4240, title: '5★ Envoy Ticket', rewardLabel: '+4 Vault Vouchers', reward: { vouchers: 4 } },
  { tier: 16, xpRequired: 4760, title: 'Grand Ink Reserve', rewardLabel: '+75 Audit Ink', reward: { ink: 75 } },
  { tier: 17, xpRequired: 5320, title: 'Academy Archive', rewardLabel: '+6 Field Manuals', reward: { manuals: 6 } },
  { tier: 18, xpRequired: 5920, title: 'Sylvanglass Prism Trim', rewardLabel: 'Emerald Prism Cover + 240 Marks', reward: { trim: 'emerald_sylvanglass', marks: 240 } },
  { tier: 19, xpRequired: 6560, title: 'Sovereign Dividend', rewardLabel: '+360 Mint Marks + 60 Ink', reward: { marks: 360, ink: 60 } },
  { tier: 20, xpRequired: 7250, title: 'Grand Realm Ambassador', rewardLabel: '+500 Marks + 5 Vault Vouchers', reward: { marks: 500, vouchers: 5 } },
];

// ============================================================================
// COURIER FIELD BOND THRESHOLDS & LORE (LV. 1 - LV. 5)
// ============================================================================

export const BOND_XP_THRESHOLDS = [0, 60, 150, 280, 460]; // Lv.1..Lv.5

export function getBondLevelFromXp(xp: number): number {
  let lvl = 1;
  for (let i = 0; i < BOND_XP_THRESHOLDS.length; i++) {
    if (xp >= BOND_XP_THRESHOLDS[i]) lvl = i + 1;
  }
  return Math.min(5, lvl);
}

export const BOND_LEVEL_PERKS: Record<number, { label: string; statBonusPercent: number }> = {
  1: { label: 'Field Acquaintance (Base)', statBonusPercent: 0 },
  2: { label: 'Trusted Wingmate (+3% All Stats · Lore I)', statBonusPercent: 3 },
  3: { label: 'Sworn Courier (+6% All Stats · Custom Ink Stamp)', statBonusPercent: 6 },
  4: { label: 'Border Confidant (+9% All Stats · Lore II)', statBonusPercent: 9 },
  5: { label: 'Bond Signature (+12% Stats & +15% Relay/Reaction Power)', statBonusPercent: 12 },
};

export function getCourierBondLore(courierName: string, originWard: string, level: number): string[] {
  const entries: string[] = [];
  if (level >= 2) {
    entries.push(
      `Dossier Note I: Before joining your charter, ${courierName} patrolled ${originWard} alone during the first Meridian blackout.`
    );
  }
  if (level >= 4) {
    entries.push(
      `Dossier Note II: ${courierName} carries a folded half-visa signed by a lost mentor—swearing to reconnect all four Worlds.`
    );
  }
  if (level >= 5) {
    entries.push(
      `Signature Oath: “Wherever your Sky-Galleon docks, my blade and seal stand beside yours.” (+15% Relay & Reaction Power)`
    );
  }
  return entries;
}
