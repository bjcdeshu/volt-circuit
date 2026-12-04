import type { HostBridge, UserProfile } from "./types.ts";

const STORAGE_PREFIX = "volt_circuit_";
const MOCK_USER_KEY = `${STORAGE_PREFIX}pilot_profile`;
const TAB_ID_SESSION_KEY = "vc_tab_id";
const TAB_MOCK_USER_SESSION_KEY = `${STORAGE_PREFIX}tab_pilot`;
const ACTIVE_TAB_CLAIM_KEY = `${STORAGE_PREFIX}active_tab_claim`;

function buildCyberPortraitDataUrl(opts: {
  bgStart: string;
  bgEnd: string;
  accent: string;
  visor: string;
  crown?: boolean;
  halo?: boolean;
  headphones?: boolean;
}): string {
  const crownMarkup = opts.crown
    ? `<polygon points="34,26 44,12 56,22 64,8 72,22 84,12 94,26" fill="${opts.accent}" opacity="0.95"/>`
    : "";
  const haloMarkup = opts.halo
    ? `<ellipse cx="64" cy="18" rx="28" ry="6" fill="none" stroke="${opts.accent}" stroke-width="3"/>`
    : "";
  const hpMarkup = opts.headphones
    ? `<path d="M28,64 A36,36 0 0,1 100,64" fill="none" stroke="${opts.accent}" stroke-width="5"/><rect x="21" y="54" width="10" height="22" rx="5" fill="${opts.accent}"/><rect x="97" y="54" width="10" height="22" rx="5" fill="${opts.accent}"/>`
    : "";

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">`,
    `<defs>`,
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="${opts.bgStart}"/>`,
    `<stop offset="100%" stop-color="${opts.bgEnd}"/>`,
    `</linearGradient>`,
    `</defs>`,
    `<rect width="128" height="128" rx="24" fill="url(#bg)"/>`,
    `<circle cx="64" cy="64" r="54" fill="none" stroke="${opts.accent}" stroke-opacity="0.28" stroke-width="2"/>`,
    haloMarkup,
    hpMarkup,
    `<path d="M26,122 C28,94 44,84 64,84 C84,84 100,94 102,122 Z" fill="#182030" stroke="${opts.accent}" stroke-width="2.5"/>`,
    `<circle cx="64" cy="58" r="25" fill="#f3e7d8" stroke="${opts.accent}" stroke-width="2"/>`,
    `<path d="M38,52 C40,32 88,32 90,52 C82,43 46,43 38,52 Z" fill="#1e293b"/>`,
    `<rect x="44" y="51" width="40" height="12" rx="6" fill="#0f172a" stroke="${opts.visor}" stroke-width="2"/>`,
    `<line x1="49" y1="57" x2="79" y2="57" stroke="${opts.visor}" stroke-width="2.5" stroke-linecap="round"/>`,
    `<path d="M56,71 Q64,76 72,71" fill="none" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/>`,
    crownMarkup,
    `</svg>`,
  ].join("");

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const MOCK_PROFILES: readonly UserProfile[] = [
  {
    id: "pilot-t1",
    username: "spark_runner",
    name: "T1 Spark Runner",
    initials: "SR",
    trustLevel: 1,
    avatarUrl: buildCyberPortraitDataUrl({
      bgStart: "#0f2027",
      bgEnd: "#203a43",
      accent: "#38bdf8",
      visor: "#67e8f9",
      headphones: true,
    }),
    isGuest: false,
  },
  {
    id: "pilot-t2",
    username: "volt_crafter",
    name: "T2 Bus Crafter",
    initials: "VC",
    trustLevel: 2,
    avatarUrl: buildCyberPortraitDataUrl({
      bgStart: "#1a1438",
      bgEnd: "#312e81",
      accent: "#a78bfa",
      visor: "#34d399",
      headphones: true,
    }),
    isGuest: false,
  },
  {
    id: "pilot-t3",
    username: "wafer_artisan",
    name: "T3 Wafer Architect",
    initials: "WA",
    trustLevel: 3,
    avatarUrl: buildCyberPortraitDataUrl({
      bgStart: "#27150a",
      bgEnd: "#451a03",
      accent: "#fbbf24",
      visor: "#fde047",
      halo: true,
    }),
    isGuest: false,
  },
  {
    id: "pilot-t4",
    username: "grid_sovereign",
    name: "T4 Grid Sovereign",
    initials: "GS",
    trustLevel: 4,
    avatarUrl: buildCyberPortraitDataUrl({
      bgStart: "#18120b",
      bgEnd: "#3b0764",
      accent: "#f59e0b",
      visor: "#f472b6",
      crown: true,
      halo: true,
    }),
    isGuest: false,
  },
  {
    id: "pilot-guest",
    username: "guest_operator",
    name: "Guest Operator",
    initials: "GO",
    trustLevel: 0,
    avatarUrl: null,
    isGuest: true,
  },
];

const memoryFallbackStore = new Map<string, string>();
let memoryTabSessionId: string | null = null;

function readSessionRaw(key: string): string | null {
  try {
    if (typeof globalThis.sessionStorage !== "undefined") {
      return globalThis.sessionStorage.getItem(key);
    }
  } catch {
    // Fall back to in-memory variable when sessionStorage is blocked.
  }
  return null;
}

function writeSessionRaw(key: string, value: string): void {
  try {
    if (typeof globalThis.sessionStorage !== "undefined") {
      globalThis.sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore sessionStorage quota or privacy restrictions.
  }
}

export function getTabSessionId(): string {
  const existing = readSessionRaw(TAB_ID_SESSION_KEY);
  if (existing && /^[a-z0-9]{4,16}$/i.test(existing)) {
    memoryTabSessionId = existing;
    return existing;
  }
  if (memoryTabSessionId) {
    return memoryTabSessionId;
  }
  const randomPart = Math.floor(Math.random() * 0xffffff + 0x100000)
    .toString(36)
    .slice(0, 6)
    .toLowerCase();
  const generated = `t${randomPart}`;
  memoryTabSessionId = generated;
  writeSessionRaw(TAB_ID_SESSION_KEY, generated);
  return generated;
}

export function sanitizeRoomCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = decodeURIComponent(value).trim().replace(/^#/, "");
  if (/^[A-Za-z0-9]{4,8}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return null;
}

function readLocationRoomCode(): string | null {
  try {
    if (typeof window !== "undefined" && window.location) {
      const searchParams = new URLSearchParams(window.location.search || "");
      const fromQuery = sanitizeRoomCode(searchParams.get("room"));
      if (fromQuery) return fromQuery;

      const rawHash = (window.location.hash || "").replace(/^#/, "");
      if (rawHash.startsWith("room=")) {
        const fromHashParam = sanitizeRoomCode(rawHash.slice(5));
        if (fromHashParam) return fromHashParam;
      }
      const directHash = sanitizeRoomCode(rawHash);
      if (directHash) return directHash;
    }
  } catch {
    // Ignore malformed location strings.
  }
  return null;
}

function prefixKey(key: string): string {
  return key.startsWith(STORAGE_PREFIX) ? key : `${STORAGE_PREFIX}${key}`;
}

function readLocalRaw(fullKey: string): string | null {
  try {
    if (typeof globalThis.localStorage !== "undefined") {
      return globalThis.localStorage.getItem(fullKey);
    }
  } catch {
    // Fall back to in-memory map when browser blocks localStorage.
  }
  return memoryFallbackStore.get(fullKey) ?? null;
}

function writeLocalRaw(fullKey: string, value: string): void {
  memoryFallbackStore.set(fullKey, value);
  try {
    if (typeof globalThis.localStorage !== "undefined") {
      globalThis.localStorage.setItem(fullKey, value);
    }
  } catch {
    // Keep value in memoryFallbackStore if quota or privacy settings block write.
  }
}

function parseSavedProfile(raw: string | null): UserProfile | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (parsed && typeof parsed.id === "string" && typeof parsed.username === "string") {
      const matched = MOCK_PROFILES.find((p) => p.id === parsed.id);
      if (matched) {
        return { ...matched };
      }
      return {
        id: parsed.id,
        username: parsed.username,
        name: typeof parsed.name === "string" ? parsed.name : parsed.username,
        initials: typeof parsed.initials === "string" ? parsed.initials : "VC",
        trustLevel: typeof parsed.trustLevel === "number" ? parsed.trustLevel : 1,
        avatarUrl: parsed.avatarUrl ?? null,
        isGuest: Boolean(parsed.isGuest),
      };
    }
  } catch {
    // Ignore corrupt profile entry.
  }
  return null;
}

function loadInitialMockProfile(): UserProfile {
  const tabId = getTabSessionId();

  const fromTabSession = parseSavedProfile(readSessionRaw(TAB_MOCK_USER_SESSION_KEY));
  if (fromTabSession) {
    return fromTabSession;
  }

  const activeClaimRaw = readLocalRaw(ACTIVE_TAB_CLAIM_KEY);
  let otherTabProfileId: string | null = null;
  if (activeClaimRaw) {
    try {
      const claim = JSON.parse(activeClaimRaw) as {
        tabId?: string;
        profileId?: string;
        ts?: number;
      };
      if (
        claim &&
        typeof claim.tabId === "string" &&
        claim.tabId !== tabId &&
        typeof claim.ts === "number" &&
        Date.now() - claim.ts < 15 * 60 * 1000
      ) {
        otherTabProfileId = typeof claim.profileId === "string" ? claim.profileId : null;
      }
    } catch {
      // Ignore malformed claim.
    }
  }

  const fromLocal = parseSavedProfile(readLocalRaw(MOCK_USER_KEY));
  let chosen: UserProfile;

  if (otherTabProfileId) {
    const distinctCandidates = MOCK_PROFILES.filter(
      (p) => !p.isGuest && p.id !== otherTabProfileId
    );
    chosen = { ...(distinctCandidates[1] ?? distinctCandidates[0] ?? MOCK_PROFILES[2]!) };
  } else {
    chosen = fromLocal ?? { ...MOCK_PROFILES[1]! };
    writeLocalRaw(
      ACTIVE_TAB_CLAIM_KEY,
      JSON.stringify({ tabId, profileId: chosen.id, ts: Date.now() })
    );
  }

  writeSessionRaw(TAB_MOCK_USER_SESSION_KEY, JSON.stringify(chosen));
  return chosen;
}

export async function initHost(): Promise<HostBridge> {
  let currentMockUser: UserProfile = loadInitialMockProfile();
  let readyCalled = false;
  let writeChain: Promise<void> = Promise.resolve();

  const readDomFullscreen = (): boolean => {
    try {
      return typeof document !== "undefined" && Boolean(document.fullscreenElement);
    } catch {
      return false;
    }
  };

  let domFullscreenActive = readDomFullscreen();

  const syncFullscreenAttr = (active: boolean): void => {
    try {
      if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.dataset.fullscreen = String(active);
      }
    } catch {
      // Ignore DOM dataset errors in headless/non-DOM environments.
    }
  };

  syncFullscreenAttr(domFullscreenActive);

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("fullscreenchange", () => {
      domFullscreenActive = readDomFullscreen();
      syncFullscreenAttr(domFullscreenActive);
    });
  }

  return {
    isSandbox: false,

    async getUser(): Promise<UserProfile> {
      return { ...currentMockUser };
    },

    setMockUser(profile: UserProfile): void {
      currentMockUser = { ...profile };
      const serialized = JSON.stringify(currentMockUser);
      writeSessionRaw(TAB_MOCK_USER_SESSION_KEY, serialized);
      writeLocalRaw(MOCK_USER_KEY, serialized);
      writeLocalRaw(
        ACTIVE_TAB_CLAIM_KEY,
        JSON.stringify({
          tabId: getTabSessionId(),
          profileId: currentMockUser.id,
          ts: Date.now(),
        })
      );
    },

    getMockProfiles(): UserProfile[] {
      return MOCK_PROFILES.map((p) => ({ ...p }));
    },

    async loadJson<T>(key: string, fallback: T): Promise<T> {
      const fullKey = prefixKey(key);
      const raw = readLocalRaw(fullKey);
      if (raw === null || raw === undefined) {
        return fallback;
      }
      try {
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    },

    async saveJson<T>(key: string, value: T): Promise<void> {
      const fullKey = prefixKey(key);
      const serialized = JSON.stringify(value);
      writeChain = writeChain.then(async () => {
        writeLocalRaw(fullKey, serialized);
      });
      return writeChain;
    },

    async copyText(text: string): Promise<boolean> {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
        // Fall through to textarea copy fallback.
      }

      try {
        if (typeof document !== "undefined") {
          const textarea = document.createElement("textarea");
          textarea.value = text;
          textarea.setAttribute("readonly", "true");
          textarea.hidden = true;
          document.body.appendChild(textarea);
          textarea.hidden = false;
          textarea.select();
          const ok = document.execCommand("copy");
          textarea.remove();
          return ok;
        }
      } catch {
        // Clipboard unavailable in headless environment.
      }
      return false;
    },

    async requestRelicNotification(
      wheelName: string
    ): Promise<{ granted: boolean; message: string }> {
      const safeWheel = wheelName.trim() || "Signature Wafer";
      return {
        granted: true,
        message: `Registered signature card [${safeWheel}] in your local Pilot Vault.`,
      };
    },

    getLaunchRoom(): string | null {
      return readLocationRoomCode();
    },

    isFullscreen(): boolean {
      domFullscreenActive = readDomFullscreen();
      return domFullscreenActive;
    },

    async toggleFullscreen(): Promise<{ active: boolean; message?: string }> {
      if (typeof document === "undefined" || !document.documentElement) {
        return { active: false, message: "Fullscreen unavailable in this environment." };
      }

      const currentlyActive = readDomFullscreen();
      if (currentlyActive) {
        if (typeof document.exitFullscreen === "function") {
          try {
            await document.exitFullscreen();
            domFullscreenActive = readDomFullscreen();
            syncFullscreenAttr(domFullscreenActive);
            return {
              active: domFullscreenActive,
              message: domFullscreenActive ? "Fullscreen active" : "Exited fullscreen mode",
            };
          } catch {
            domFullscreenActive = readDomFullscreen();
            syncFullscreenAttr(domFullscreenActive);
            return { active: domFullscreenActive, message: "Press Esc to exit fullscreen" };
          }
        }
        domFullscreenActive = false;
        syncFullscreenAttr(false);
        return { active: false, message: "Fullscreen exit unsupported" };
      }

      const rootEl = document.documentElement;
      if (typeof rootEl.requestFullscreen === "function") {
        try {
          await rootEl.requestFullscreen();
          domFullscreenActive = readDomFullscreen();
          syncFullscreenAttr(domFullscreenActive);
          return {
            active: domFullscreenActive,
            message: domFullscreenActive
              ? "Fullscreen mode enabled (press Esc to exit)"
              : "Native fullscreen restricted in embedded viewport",
          };
        } catch {
          domFullscreenActive = readDomFullscreen();
          syncFullscreenAttr(domFullscreenActive);
          return {
            active: domFullscreenActive,
            message: "Fullscreen restricted by browser or iframe sandbox",
          };
        }
      }

      return { active: false, message: "Native fullscreen unsupported in this browser" };
    },

    async markReady(): Promise<void> {
      if (readyCalled) return;
      readyCalled = true;
    },
  };
}
