import type {
  CommunityPoolResponse,
  DuelMode,
  LeaderboardResponse,
  LiveEmoteId,
  PvpLeaderboardEntry,
  ServerDuelMessage,
  SubmitRunRequest,
  SubmitRunResponse,
  SyncCardRequest,
  SyncCardResponse,
  WorkshopListResponse,
  WorkshopSubmitRequest,
  WorkshopSubmitResponse,
  WorkshopVoteResponse,
} from "./multiplayer-protocol.ts";
import type { PvpFighter, UserProfile } from "./types.ts";

export interface NetRuntimeContext {
  isSandbox: boolean;
  user: UserProfile;
  tabId: string;
}

export type LiveConnectionPhase =
  | "connecting"
  | "open"
  | "reconnecting"
  | "closed";

export interface ConnectLiveDuelOptions {
  mode: DuelMode;
  roomCode: string;
  getFighter: () => PvpFighter;
  onPhaseChange?: (phase: LiveConnectionPhase) => void;
  onServerMessage: (msg: ServerDuelMessage) => void;
  onUnavailable?: (reason: string) => void;
}

export interface LiveDuelConnection {
  sendCircuitDraw(round: number): void;
  sendCircuitBank(round: number): void;
  sendCircuitFilter(round: number): void;
  sendClashCommit(round: number, slotIndex: number, allIn?: boolean): void;
  sendReorder(fromIndex: number, toIndex: number): void;
  sendEmote(emoteId: LiveEmoteId): void;
  sendRematch(fighter: PvpFighter): void;
  sendSync(): void;
  close(): void;
  getClockOffsetMs(): number;
  isConnected(): boolean;
}

export interface NetClient {
  isBackendOnline(): boolean;
  hasCheckedHealth(): boolean;
  onStatusChange(listener: (online: boolean) => void): () => void;
  probeHealth(): Promise<boolean>;
  syncTrueCardAndSquad(payload: SyncCardRequest): Promise<SyncCardResponse | null>;
  fetchCommunityPool(limit?: number): Promise<CommunityPoolResponse | null>;
  fetchLeaderboards(opts?: {
    tab?: "pve" | "pvp" | "all";
    seed?: string;
  }): Promise<LeaderboardResponse | null>;
  submitAscensionRun(payload: SubmitRunRequest): Promise<SubmitRunResponse | null>;
  fetchWorkshop(): Promise<WorkshopListResponse | null>;
  submitWorkshopCard(
    payload: WorkshopSubmitRequest
  ): Promise<WorkshopSubmitResponse | null>;
  voteWorkshopCard(submissionId: string): Promise<WorkshopVoteResponse | null>;
  connectLiveDuel(opts: ConnectLiveDuelOptions): LiveDuelConnection;
}

export function buildOfflinePvpLeaderboard(
  currentUser: UserProfile,
  localWins = 0,
  localLosses = 0
): PvpLeaderboardEntry[] {
  const seeds: Array<{
    username: string;
    displayName: string;
    trustLevel: number;
    rating: number;
    wins: number;
    losses: number;
    streak: number;
    signatureWheel: string;
  }> = [
    {
      username: "hex_sovereign",
      displayName: "Hex Sovereign",
      trustLevel: 4,
      rating: 1468,
      wins: 29,
      losses: 4,
      streak: 6,
      signatureWheel: "Aegis Bus Array",
    },
    {
      username: "kernel_monk",
      displayName: "Kernel Ascetic",
      trustLevel: 4,
      rating: 1392,
      wins: 22,
      losses: 6,
      streak: 4,
      signatureWheel: "Bare-Metal Core",
    },
    {
      username: "midnight_clock",
      displayName: "Midnight Overclocker",
      trustLevel: 3,
      rating: 1335,
      wins: 18,
      losses: 7,
      streak: 3,
      signatureWheel: "Turbo Surge Bus",
    },
    {
      username: "arc_sniper",
      displayName: "Arc Capacitor",
      trustLevel: 3,
      rating: 1284,
      wins: 15,
      losses: 8,
      streak: 2,
      signatureWheel: "Zero-Latency Relay",
    },
    {
      username: "wafer_warden",
      displayName: "Wafer Warden",
      trustLevel: 3,
      rating: 1246,
      wins: 12,
      losses: 7,
      streak: 1,
      signatureWheel: "Cryo Stabilizer",
    },
    {
      username: "pulse_weaver",
      displayName: "Pulse Weaver",
      trustLevel: 2,
      rating: 1198,
      wins: 9,
      losses: 8,
      streak: 1,
      signatureWheel: "Harmonic Shunt",
    },
  ];

  const myRating = Math.max(800, 1200 + localWins * 24 - localLosses * 14);
  const merged = seeds.filter((s) => s.username !== currentUser.username);
  const entries: Array<Omit<PvpLeaderboardEntry, "rank">> = merged.map((s) => ({
    username: s.username,
    displayName: s.displayName,
    initials: s.displayName.slice(0, 2).toUpperCase() || "VC",
    trustLevel: s.trustLevel,
    rating: s.rating,
    wins: s.wins,
    losses: s.losses,
    streak: s.streak,
    signatureWheels: [s.signatureWheel],
    isPlayer: false,
  }));

  if (localWins > 0 || localLosses > 0 || !currentUser.isGuest) {
    entries.push({
      username: currentUser.username,
      displayName: currentUser.name,
      initials: currentUser.initials || currentUser.name.slice(0, 2).toUpperCase() || "VC",
      trustLevel: currentUser.trustLevel,
      rating: myRating,
      wins: localWins,
      losses: localLosses,
      streak: localWins > 0 ? 1 : 0,
      signatureWheels: ["Signature Circuit"],
      isPlayer: true,
    });
  }

  entries.sort((a, b) => b.rating - a.rating || b.wins - a.wins);
  return entries.slice(0, 15).map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

export function createNetClient(
  _getContext: () => NetRuntimeContext
): NetClient {
  let healthChecked = false;
  const statusListeners = new Set<(online: boolean) => void>();

  return {
    isBackendOnline(): boolean {
      return false;
    },

    hasCheckedHealth(): boolean {
      return healthChecked;
    },

    onStatusChange(listener: (online: boolean) => void): () => void {
      statusListeners.add(listener);
      return () => {
        statusListeners.delete(listener);
      };
    },

    async probeHealth(): Promise<boolean> {
      healthChecked = true;
      return false;
    },

    async syncTrueCardAndSquad(
      _payload: SyncCardRequest
    ): Promise<SyncCardResponse | null> {
      return null;
    },

    async fetchCommunityPool(_limit = 36): Promise<CommunityPoolResponse | null> {
      return null;
    },

    async fetchLeaderboards(_opts?: {
      tab?: "pve" | "pvp" | "all";
      seed?: string;
    }): Promise<LeaderboardResponse | null> {
      return null;
    },

    async submitAscensionRun(
      _payload: SubmitRunRequest
    ): Promise<SubmitRunResponse | null> {
      return null;
    },

    async fetchWorkshop(): Promise<WorkshopListResponse | null> {
      return null;
    },

    async submitWorkshopCard(
      _payload: WorkshopSubmitRequest
    ): Promise<WorkshopSubmitResponse | null> {
      return null;
    },

    async voteWorkshopCard(
      _submissionId: string
    ): Promise<WorkshopVoteResponse | null> {
      return null;
    },

    connectLiveDuel(opts: ConnectLiveDuelOptions): LiveDuelConnection {
      opts.onPhaseChange?.("closed");
      opts.onUnavailable?.(
        "Standalone offline build — switch to AI Arena mode to battle simulated circuits."
      );
      return {
        sendCircuitDraw() {},
        sendCircuitBank() {},
        sendCircuitFilter() {},
        sendClashCommit() {},
        sendReorder() {},
        sendEmote() {},
        sendRematch() {},
        sendSync() {},
        close() {},
        getClockOffsetMs() {
          return 0;
        },
        isConnected() {
          return false;
        },
      };
    },
  };
}
