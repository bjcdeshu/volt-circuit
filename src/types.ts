export type SynergyTag = "vibe" | "opensource" | "baipiao" | "moyu" | "hardcore";

export type StatKey = "energy" | "sanity" | "quota";

export type HoloRarity = "common" | "rare" | "phantom" | "legendary";

export type BuildPillarId = "berserk" | "drama" | "hoarder" | "guardian";

export type ArchetypeId =
  | "arch_3am_warlord"
  | "arch_vibe_allin"
  | "arch_wheel_forger"
  | "arch_iced_americano"
  | "arch_300floor_king"
  | "arch_melon_rep"
  | "arch_redlog_alchemist"
  | "arch_edge_walker"
  | "arch_wool_radar"
  | "arch_relay_bodhisattva"
  | "arch_heirloom_vps"
  | "arch_429_router"
  | "arch_qin_warden"
  | "arch_pantry_immortal"
  | "arch_spoonfeed_guru"
  | "arch_sandbox_pass";

export type PersonaAccessoryId =
  | "qin_crown"
  | "cyber_visor"
  | "anc_headphones"
  | "yixing_teapot"
  | "melon_shades"
  | "overload_halo";

export type PersonaFoilTint = "gold" | "cyan" | "violet" | "emerald";

export interface Stats {
  energy: number;
  sanity: number;
  quota: number;
}

export type GameMode = "daily" | "free";

export interface UserProfile {
  id: string;
  username: string;
  name: string;
  initials: string;
  trustLevel: number;
  avatarUrl: string | null;
  isGuest: boolean;
}

export interface FellowCardMeta {
  username: string;
  displayName: string;
  trustLevel: number;
  serialNo: string;
  avatarSeed: string;
  avatarUrl?: string | null;
  shortSkill: string;
  quote: string;
  isPlayerCast?: boolean;
  notifyOptIn?: boolean;
  archetypeId?: ArchetypeId;
  pillar?: BuildPillarId;
  accessoryId?: PersonaAccessoryId;
  foilTint?: PersonaFoilTint;
  swornPartners?: string[];
  assistCount?: number;
}

export interface ChoiceImpact {
  energy?: number;
  sanity?: number;
  quota?: number;
  baseRep: number;
  multBonus?: number;
  tags?: SynergyTag[];
  flavorOutcome: string;
}

export interface EventCard {
  id: string;
  title: string;
  category: string;
  body: string;
  minStage?: number;
  maxStage?: number;
  isDaily?: boolean;
  isTombstone?: boolean;
  isBoss?: boolean;
  author?: {
    username: string;
    trustLevel: number;
    initials: string;
  };
  left: {
    label: string;
    hint: string;
    impact: ChoiceImpact;
  };
  right: {
    label: string;
    hint: string;
    impact: ChoiceImpact;
  };
}

export interface WheelTriggerContext {
  side: "left" | "right";
  turn: number;
  stage: number;
  statsBefore: Stats;
  statsAfter: Stats;
  choiceTags: SynergyTag[];
  equippedTags: SynergyTag[];
  streakSameSide: number;
}

export interface WheelEffectResult {
  triggered: boolean;
  deltaBase?: number;
  multFactor?: number;
  deltaStats?: Partial<Stats>;
  rivalStatDelta?: Partial<Stats>;
  shieldDeath?: boolean;
  reason?: string;
}

export interface WheelDef {
  id: string;
  name: string;
  code: string;
  rarity: HoloRarity;
  starLevel?: 1 | 2 | 3;
  tags: SynergyTag[];
  desc: string;
  shortSkill?: string;
  quote?: string;
  archetypeId?: ArchetypeId;
  pillar?: BuildPillarId;
  accessoryId?: PersonaAccessoryId;
  foilTint?: PersonaFoilTint;
  swornPartners?: string[];
  assistCount?: number;
  fellow?: FellowCardMeta;
  author?: {
    username: string;
    trustLevel: number;
    initials: string;
    notifyOptIn?: boolean;
  };
  evaluate: (ctx: WheelTriggerContext) => WheelEffectResult;
}

export interface ChoicePreview {
  side: "left" | "right";
  label: string;
  impactDots: Record<StatKey, -2 | -1 | 0 | 1 | 2>;
  triggeredSlotIndices: number[];
  slotPreviews: Array<{
    slotIndex: number;
    wheelName: string;
    badge: string;
  }>;
}

export interface PlayerTrueCard {
  id: string;
  username: string;
  displayName: string;
  trustLevel: number;
  avatarUrl: string | null;
  avatarSeed: string;
  rarity: HoloRarity;
  tag: SynergyTag;
  shortSkill: string;
  quote: string;
  serialNo: string;
  castAt: string;
  archetypeId?: ArchetypeId;
  pillar?: BuildPillarId;
  accessoryId?: PersonaAccessoryId;
  foilTint?: PersonaFoilTint;
  openerIdx?: number;
  closerIdx?: number;
  swornPartners?: string[];
  assistCount?: number;
}

export interface TradeOffer {
  id: string;
  traderUsername: string;
  traderDisplayName: string;
  traderTrustLevel: number;
  traderAvatarSeed: string;
  offeredWheel: WheelDef;
  wantedTag: SynergyTag;
  message: string;
}

export interface LiveFeedItem {
  id: string;
  username: string;
  trustLevel: number;
  avatarSeed: string;
  actionText: string;
  rarity: HoloRarity;
}

export interface TriggerStep {
  slotIndex: number;
  wheelId: string;
  wheelName: string;
  deltaBase: number;
  multFactor: number;
  deltaStats?: Partial<Stats>;
  runningBase: number;
  runningMult: number;
  reason: string;
}

export interface DeathInfo {
  stat: StatKey;
  turn: number;
  stage: number;
  title: string;
  epitaph: string;
}

export interface TurnResolution {
  cardId: string;
  side: "left" | "right";
  outcomeText: string;
  statsBefore: Stats;
  statsAfter: Stats;
  baseAdded: number;
  finalMult: number;
  repGained: number;
  resonanceBonus: {
    tag: SynergyTag;
    count: number;
    mult: number;
  } | null;
  steps: TriggerStep[];
  died: DeathInfo | null;
  shieldSavedStat?: StatKey | null;
  shieldWheelName?: string | null;
  stageCleared: boolean;
  ascendedLv4: boolean;
}

export interface DailyWeather {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  desc: string;
  statModifiers?: Partial<Stats>;
  tagBoost?: {
    tag: SynergyTag;
    mult: number;
  };
  targetScale?: number;
}

export interface DailyPulse {
  weather: DailyWeather;
  dailyCards: EventCard[];
  seed: string;
}

// ============================================================================
// v2.0 Simultaneous Holo-Unit Clash ("对线对撞") & Legacy Crest Contracts
// ============================================================================

export type DuelSeat = "a" | "b";

export type DuelMode = "room" | "quick";

export type DuelRoomStatus =
  | "waiting_for_rival"
  | "playing"
  | "responding"
  | "finished";

export type CombatCardKind =
  | "strike"
  | "dodge"
  | "peach"
  | "espresso"
  | "steal"
  | "unplug"
  | "melon"
  | "duel"
  | "storm429"
  | "mute"
  | "qin_ward"
  | "repeater"
  | "vps_shield";

export type CombatCardCategory = "basic" | "trick" | "equipment";

export interface CombatCardDef {
  kind: CombatCardKind;
  category: CombatCardCategory;
  icon: string;
  name: string;
  classicRef: string;
  shortTag: string;
  desc: string;
  plusDesc: string;
  baseCopies: number;
}

export interface CombatCard {
  uid: string;
  kind: CombatCardKind;
  category: CombatCardCategory;
  name: string;
  icon: string;
  classicRef: string;
  shortTag: string;
  desc: string;
  isPlus?: boolean;
  stampedBy?: string;
  stampedTitle?: string;
}

export type CombatSfxCue =
  | "strike_slash"
  | "strike_crit"
  | "dodge_parry"
  | "dodge_auto"
  | "peach_heal"
  | "espresso_boost"
  | "ward_shatter"
  | "assist_skill"
  | "trick_clash"
  | "card_slide"
  | "score_slam"
  | "crash"
  | "stage_clear"
  | "ascension";

export type AiDifficulty = "afk" | "rookie" | "normal" | "veteran" | "master";

export type ClashVerdict = "counter" | "star" | "standoff" | "sudden_death";

export type ClashStampChar = "\u8f70" | "\u7834" | "\u7a33" | "\u65a9" | "\u514b" | "\u538b" | "\u50f5";

export type CircuitBoltColor = "white" | "red";

export type CircuitRoundStatus = "pulling" | "banked" | "overloaded";

export interface CloudCountsView {
  whiteLeft: number;
  redLeft: number;
  totalLeft: number;
}

export type StageAnomalyId =
  | "clear_rack"
  | "night_3am"
  | "storm_roll"
  | "surge_open"
  | "boss_repeater"
  | "boss_counter"
  | "boss_429_allin"
  | "boss_judge";

export interface StageAnomalyDef {
  id: StageAnomalyId;
  title: string;
  shortLabel: string;
  desc: string;
  iconGlyph: string;
  isPvpSymmetric?: boolean;
}

export interface PillarResonanceState {
  pillar: BuildPillarId | null;
  count: number;
  bonusMaxHp: number;
  roundStartShield: number;
  chainThunderReady: boolean;
  chainThunderUsed: boolean;
}

export interface ClashUnitSlot {
  slotIndex: number;
  isHero: boolean;
  wheelId: string;
  code: string;
  name: string;
  handle: string;
  trustLevel: number;
  rarity: HoloRarity;
  archetypeId: ArchetypeId;
  archetypeTitle: string;
  pillar: BuildPillarId;
  starLevel: 1 | 2 | 3;
  skillName: string;
  shortSkill: string;
  star2Short: string;
  star3Short: string;
  desc: string;
  quote: string;
  signatureCardKind: CombatCardKind;
  accessoryId: PersonaAccessoryId;
  foilTint?: PersonaFoilTint;
  avatarSeed: string;
  avatarUrl?: string | null;
  swornPartners?: string[];
  assistCount?: number;
  restRemaining: number;
  deployments: number;
  wins: number;
  capacitorCharge: number;
  boltsPassedThisRound: number;
  whitePullsThisRound: number;
  redPurifiedThisRound: number;
  qinLampSavedThisRound: boolean;
  triggersThisMatch: number;
}

export interface CircuitCardTrace {
  slotIndex: number;
  wheelId: string;
  archetypeId: ArchetypeId;
  pillar: BuildPillarId;
  name: string;
  star: 1 | 2 | 3;
  triggered: boolean;
  summary: string;
  boltColorIn: CircuitBoltColor;
  boltColorOut: CircuitBoltColor;
  boltsIn: number;
  boltsOut: number;
  shieldDelta: number;
  lampsDelta: number;
  poolBonusDelta: number;
  rivalPoolDelta: number;
  healDelta: number;
}

export interface ClashStar3CutIn {
  seat: DuelSeat;
  handle: string;
  name: string;
  archetypeTitle: string;
  quote: string;
  pillar: BuildPillarId;
  signatureCardKind: CombatCardKind;
}

export interface CircuitPullOutcome {
  seat: DuelSeat;
  round: number;
  pullIndex: number;
  rawColor: CircuitBoltColor;
  effectiveColor: CircuitBoltColor;
  filterUsed: boolean;
  traces: CircuitCardTrace[];
  boltsIntoPool: number;
  poolBefore: number;
  poolAfter: number;
  rivalPoolBefore: number;
  rivalPoolAfter: number;
  shieldBefore: number;
  shieldAfter: number;
  lampsBefore: number;
  lampsAfter: number;
  overloaded: boolean;
  cloudExhausted: boolean;
  qinSavedOverload: boolean;
  star3CutIn: ClashStar3CutIn | null;
  headline: string;
  detail: string;
}

export interface ClashCommit {
  round: number;
  slotIndex: number;
  allIn: boolean;
}

export interface CircuitRoundBaseline {
  startHp: number;
  carryShield: number;
  qinLampSaveUsed: boolean;
  capacitorByWheel: Record<string, number>;
  triggersByWheel: Record<string, number>;
  openingPoolShaved: number;
  externalPoolGained: number;
  externalShieldGained: number;
  melonDeploymentsByWheel: Record<string, number>;
}

export interface ClashFighterState {
  seat: DuelSeat;
  fighter: PvpFighter;
  hp: number;
  maxHp: number;
  shield: number;
  thunderPool: number;
  lamps: number;
  pullsThisRound: number;
  roundStatus: CircuitRoundStatus;
  filterArmed: boolean;
  allInUsed: boolean;
  reviveUsed: boolean;
  qinLampSaveUsed: boolean;
  sandboxShieldUsed: boolean;
  totalDamageDealt: number;
  cloudDeck: CircuitBoltColor[];
  lastPull: CircuitPullOutcome | null;
  openingTraces: CircuitCardTrace[];
  roundBaseline?: CircuitRoundBaseline;
  nextWinThunderBonus: number;
  lastDeployedSlot: number | null;
  lastDeployedPillar: BuildPillarId | null;
  resonance: PillarResonanceState;
  slots: ClashUnitSlot[];
  pendingCommit: ClashCommit | null;
}

export interface PublicFighterCombatView {
  seat: DuelSeat;
  username: string;
  displayName: string;
  heroArchetype: ArchetypeId;
  heroTitle: string;
  heroPillar: BuildPillarId;
  heroSkillName: string;
  heroShortSkill: string;
  hp: number;
  maxHp: number;
  shield: number;
  thunderPool: number;
  lamps: number;
  pullsThisRound: number;
  roundStatus: CircuitRoundStatus;
  filterArmed: boolean;
  allInUsed: boolean;
  reviveUsed: boolean;
  qinLampSaveUsed: boolean;
  totalDamageDealt: number;
  cloudCounts: CloudCountsView;
  lastPull: CircuitPullOutcome | null;
  openingTraces: CircuitCardTrace[];
  nextWinThunderBonus: number;
  lastDeployedSlot: number | null;
  lastDeployedPillar: BuildPillarId | null;
  hasLockedCommit: boolean;
  resonance: PillarResonanceState;
  slots: ClashUnitSlot[];
}

export interface CircuitVolleyOutcome {
  round: number;
  seatAPool: number;
  seatBPool: number;
  seatAShieldBefore: number;
  seatBShieldBefore: number;
  seatAShieldAbsorbed: number;
  seatBShieldAbsorbed: number;
  seatAStatus: CircuitRoundStatus;
  seatBStatus: CircuitRoundStatus;
  qinLockedA: boolean;
  qinLockedB: boolean;
  seatACommit: ClashCommit;
  seatBCommit: ClashCommit;
  seatASlot: ClashUnitSlot;
  seatBSlot: ClashUnitSlot;
  seatAEffectiveStar: number;
  seatBEffectiveStar: number;
  seatAChainActive: boolean;
  seatBChainActive: boolean;
  verdict: ClashVerdict;
  winnerSeat: DuelSeat | null;
  stampChar: ClashStampChar;
  impactTier: 1 | 2 | 3 | 4;
  isFinisher: boolean;
  baseThunder: number;
  carryoverBefore: number;
  anomalyBonus: number;
  stakeBeforeMultiplier: number;
  allInMultiplier: 1 | 2 | 3;
  finalThunder: number;
  damageToA: number;
  damageToB: number;
  healedA: number;
  healedB: number;
  carryoverAfter: number;
  seatAHpBefore: number;
  seatAHpAfter: number;
  seatBHpBefore: number;
  seatBHpAfter: number;
  skillTriggeredA: string | null;
  skillTriggeredB: string | null;
  star3CutIn: ClashStar3CutIn | null;
  headline: string;
  detail: string;
}

export type ClashRoundOutcome = CircuitVolleyOutcome;

export interface DuelMatchState {
  seed: string;
  rngState: number;
  rngCalls: number;
  phase: "playing" | "finished";
  roundNumber: number;
  maxRounds: number;
  bankBonusThunder: number;
  baseThunder: number;
  carryoverThunder: number;
  currentStake: number;
  anomaly: StageAnomalyDef;
  seatA: ClashFighterState;
  seatB: ClashFighterState;
  lastPull: CircuitPullOutcome | null;
  lastOutcome: ClashRoundOutcome | null;
  pullHistory: CircuitPullOutcome[];
  history: ClashRoundOutcome[];
  battleLog: string[];
  winner: DuelSeat | null;
}

// Legacy type declarations retained for Wave 1A downstream compatibility
export interface AssistSlotState {
  slotIndex: number;
  wheelId: string;
  name: string;
  handle: string;
  archetypeId: ArchetypeId;
  pillar: BuildPillarId;
  starLevel: 1 | 2 | 3;
  skillName: string;
  shortDesc: string;
  cooldown: number;
  cooldownRemaining: number;
  usedThisTurn: boolean;
  activations: number;
}

export type AssistSlotView = AssistSlotState;

export interface EquippedArtifactView {
  kind: "repeater" | "vps_shield";
  name: string;
  icon: string;
  isPlus?: boolean;
  stampedBy?: string;
}

export interface FighterCombatState {
  seat: DuelSeat;
  fighter: PvpFighter;
  heroWheel: WheelDef;
  heroArchetype: ArchetypeId;
  hp: number;
  maxHp: number;
  handLimitBonus: number;
  hand: CombatCard[];
  deck: CombatCard[];
  discard: CombatCard[];
  wardShield: boolean;
  muted: boolean;
  weapon: CombatCard | null;
  armor: CombatCard | null;
  strikesUsed: number;
  strikeLimit: number;
  nextStrikeBonus: number;
  espressoUsedThisTurn: number;
  damagedThisTurn: boolean;
  trickDrawCountThisTurn: number;
  cafeDrawUsedThisTurn: boolean;
  routerDrawUsedThisTurn: boolean;
  assistsUsedThisTurn: number;
  reviveUsed: boolean;
  assists: AssistSlotState[];
}

export interface PendingAttackState {
  kind: "strike" | "storm429" | "duel";
  sourceSeat: DuelSeat;
  targetSeat: DuelSeat;
  initiatorSeat: DuelSeat;
  damage: number;
  card: CombatCard;
  promptText: string;
  isBoosted?: boolean;
}

export interface PendingAttackView {
  kind: "strike" | "storm429" | "duel";
  sourceSeat: DuelSeat;
  targetSeat: DuelSeat;
  damage: number;
  promptText: string;
  card?: CombatCard;
  isBoosted?: boolean;
}

export type CombatAction =
  | { type: "play_card"; cardUid: string }
  | { type: "use_assist"; slotIndex: number }
  | { type: "end_turn" }
  | { type: "respond"; cardUid: string | null };

export interface CombatStepEvent {
  seq: number;
  actorSeat: DuelSeat;
  actionType:
    | CombatAction["type"]
    | "turn_start"
    | "auto_dodge"
    | "auto_save"
    | "mute_judge"
    | "sudden_death";
  card?: CombatCard | null;
  sfx: CombatSfxCue;
  pillar?: BuildPillarId;
  banner: string;
  detail: string;
  damageDealt?: number;
  healed?: number;
  targetSeat?: DuelSeat;
  isCrit?: boolean;
}

export interface PveBossProfile {
  stage: number;
  id: string;
  name: string;
  title: string;
  subtitle: string;
  taunt: string;
  difficulty: AiDifficulty;
  anomalyId?: StageAnomalyId;
  hpOverride?: number;
  rewardRep: number;
  fighter: PvpFighter;
}

export type ActionRecord =
  | { type: "circuit_draw" }
  | { type: "circuit_bank" }
  | { type: "circuit_filter" }
  | { type: "circuit_reorder"; order: number[] }
  | { type: "clash_commit"; slotIndex: number; allIn?: boolean }
  | { type: "choice"; side: "left" | "right" }
  | { type: "combat"; action: CombatAction }
  | { type: "draft"; pickIndex: number; replaceSlot?: number }
  | { type: "reorder"; fromIndex: number; toIndex: number }
  | { type: "enter_endless" };

export interface RunState {
  seed: string;
  mode: GameMode;
  user: UserProfile;
  weather: DailyWeather;
  stage: number;
  turnInStage: number;
  stageMaxTurns?: number;
  turnsInStage?: number;
  totalTurn: number;
  stats: Stats;
  reputation: number;
  stageTarget: number;
  wheels: WheelDef[];
  usedShieldWheelIds?: string[];
  ascendedEver?: boolean;
  endlessMode?: boolean;
  endlessStagesCleared?: number;
  duel: DuelMatchState;
  boss: PveBossProfile;
  currentCard: EventCard | null;
  usedCardIds: string[];
  phase: "playing" | "drafting" | "gameover" | "victory";
  draftOptions: WheelDef[];
  death: DeathInfo | null;
  history: ActionRecord[];
  streakSide: {
    side: "left" | "right" | null;
    count: number;
  };
  lastResolution: TurnResolution | null;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  initials: string;
  trustLevel: number;
  score: number;
  ascended: boolean;
  wheels: string[];
  epitaphOrBuild: string;
  isPlayer?: boolean;
}

export interface WorkshopSubmission {
  id: string;
  author: string;
  trustLevel: number;
  title: string;
  body: string;
  leftLabel: string;
  rightLabel: string;
  votes: number;
  createdAt: string;
  card: EventCard;
}

export type TrickId = "unplug" | "borrow" | "shield";

export interface TrickDef {
  id: TrickId;
  name: string;
  classicRef: string;
  shortDesc: string;
}

export interface PvpFighter {
  id: string;
  username: string;
  displayName: string;
  trustLevel: number;
  avatarSeed: string;
  avatarUrl?: string | null;
  taunt: string;
  wheels: WheelDef[];
}

export interface PvpRoundResult {
  round: number;
  card: EventCard;
  playerSide: "left" | "right";
  rivalSide: "left" | "right";
  playerTrick: TrickId | null;
  rivalTrick: TrickId | null;
  trickBanner: string;
  silencedPlayerSlot: number | null;
  silencedRivalSlot: number | null;
  playerScore: number;
  rivalScore: number;
  playerSteps: TriggerStep[];
  rivalSteps: TriggerStep[];
  playerStatsBefore: Stats;
  playerStatsAfter: Stats;
  rivalStatsBefore: Stats;
  rivalStatsAfter: Stats;
  playerGuardBroken: StatKey | null;
  rivalGuardBroken: StatKey | null;
  playerShieldSaved?: boolean;
  rivalShieldSaved?: boolean;
  winner: "player" | "rival" | "draw";
  damageToPlayer: number;
  damageToRival: number;
}

export interface PvpMatchState {
  seed: string;
  roomCode: string | null;
  round: number;
  maxRounds: number;
  player: PvpFighter;
  rival: PvpFighter;
  duel: DuelMatchState;
  lastOutcome?: ClashRoundOutcome | null;
  clashHistory?: ClashRoundOutcome[];
  activeSeat: DuelSeat;
  respondingSeat: DuelSeat | null;
  lastStep: CombatStepEvent | null;
  playerHearts: number;
  rivalHearts: number;
  playerMaxHearts: number;
  rivalMaxHearts: number;
  playerStats?: Stats;
  rivalStats?: Stats;
  playerUsedShieldIds?: string[];
  rivalUsedShieldIds?: string[];
  playerTotalScore: number;
  rivalTotalScore: number;
  playerTricksLeft: TrickId[];
  rivalTricksLeft: TrickId[];
  currentCard: EventCard | null;
  usedCardIds: string[];
  phase: "playing" | "responding" | "finished";
  winner: "player" | "rival" | null;
  lastRound: PvpRoundResult | null;
  rounds: PvpRoundResult[];
}

export interface HostBridge {
  isSandbox: boolean;
  getUser(): Promise<UserProfile>;
  setMockUser(profile: UserProfile): void;
  getMockProfiles(): UserProfile[];
  loadJson<T>(key: string, fallback: T): Promise<T>;
  saveJson<T>(key: string, value: T): Promise<void>;
  copyText(text: string): Promise<boolean>;
  requestRelicNotification(wheelName: string): Promise<{ granted: boolean; message: string }>;
  getLaunchRoom(): string | null;
  toggleFullscreen(): Promise<{ active: boolean; message?: string }>;
  isFullscreen(): boolean;
  markReady(): Promise<void>;
}

export type LiveEmoteId =
  | "unplug_taunt"
  | "qin_shield"
  | "question_mark"
  | "mercy_boss";

export interface PvpLeaderboardEntry {
  rank: number;
  username: string;
  displayName: string;
  initials: string;
  trustLevel: number;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  signatureWheels: string[];
  isPlayer?: boolean;
}
