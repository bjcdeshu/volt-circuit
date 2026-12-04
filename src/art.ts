import type {
  ArchetypeId,
  BuildPillarId,
  ClashUnitSlot,
  CombatCardKind,
  EventCard,
  HoloRarity,
  WheelDef,
} from "./types";
import { BUILD_PILLAR_MAP } from "./data/archetypes.ts";
import { attachHoloCardPhysics, type HoloTiltHandle } from "./pack3d";
import {
  createCardBackTalismanSvg,
  createEtchedCrestSvg,
  PILLAR_SEAL_CHARS,
} from "./talisman-art";

const SVG_NS = "http://www.w3.org/2000/svg";
let artSvgUidSeq = 0;

function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number>
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
  }
  return el;
}

const ROMAN_NUMERALS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
  "XIII",
  "XIV",
  "XV",
  "XVI",
  "XVII",
  "XVIII",
  "XIX",
  "XX",
] as const;

interface TarotTheme {
  bgTop: string;
  bgBot: string;
  glow: string;
  accent: string;
  secondary: string;
  motif:
    | "boss"
    | "mandala"
    | "constellation"
    | "lightning"
    | "oasis"
    | "monolith"
    | "festival"
    | "tomb"
    | "scales"
    | "shield"
    | "prism";
}

function pickTarotTheme(card: EventCard, h: number): TarotTheme {
  const bossFlag = Boolean((card as EventCard & { isBoss?: boolean }).isBoss);
  if (bossFlag) {
    return {
      bgTop: "#1f080a",
      bgBot: "#05070e",
      glow: "#d84b3e",
      accent: "#e2c280",
      secondary: "#b8332a",
      motif: "boss",
    };
  }
  if (card.isTombstone) {
    return {
      bgTop: "#14100d",
      bgBot: "#05070e",
      glow: "#c9a45c",
      accent: "#e2c280",
      secondary: "#7fb2d8",
      motif: "tomb",
    };
  }
  if (card.isDaily) {
    return {
      bgTop: "#141828",
      bgBot: "#05070e",
      glow: "#c9a45c",
      accent: "#e2c280",
      secondary: "#7fd1c1",
      motif: "festival",
    };
  }

  const cat = `${card.category}${card.title}`;
  if (/coffee|off grid|tea|break|sleep|\u5496\u5561|\u6478\u9c7c|\u7761|\u8336|\u517b\u751f|\u65e5\u5e38/i.test(cat)) {
    return {
      bgTop: "#0a1c1d",
      bgBot: "#05070e",
      glow: "#7fd1c1",
      accent: "#7fd1c1",
      secondary: "#e2c280",
      motif: "oasis",
    };
  }
  if (/open source|repo|star|docs|community|\u5f00\u6e90|\u4ed3\u5e93|\u6587\u6863|\u793e\u533a/i.test(cat)) {
    return {
      bgTop: "#0c1828",
      bgBot: "#05070e",
      glow: "#7fb2d8",
      accent: "#7fb2d8",
      secondary: "#e2c280",
      motif: "constellation",
    };
  }
  if (/compute|quota|node|invoice|scavenger|free tier|\u7b97\u529b|\u989d\u5ea6|\u8282\u70b9|\u8d26\u5355|\u767d\u5ad6|\u62bd\u98ce/i.test(cat)) {
    return {
      bgTop: "#0e1528",
      bgBot: "#05070e",
      glow: "#7fb2d8",
      accent: "#c9a45c",
      secondary: "#d8863e",
      motif: "lightning",
    };
  }
  if (/bare metal|source|refactor|environment|performance|sandbox|\u786c\u6838|\u6e90\u7801|\u91cd\u6784|\u73af\u5883|\u6027\u80fd|\u6c99\u76d2/i.test(cat)) {
    return {
      bgTop: "#181012",
      bgBot: "#05070e",
      glow: "#d84b3e",
      accent: "#e2c280",
      secondary: "#d8863e",
      motif: "monolith",
    };
  }

  const fallbackMotifs: ReadonlyArray<TarotTheme["motif"]> = [
    "mandala",
    "scales",
    "shield",
    "prism",
  ];
  const motif = fallbackMotifs[h % fallbackMotifs.length]!;
  return {
    bgTop: "#0e1324",
    bgBot: "#05070e",
    glow: "#c9a45c",
    accent: "#e2c280",
    secondary: "#7fd1c1",
    motif,
  };
}

/**
 * Builds a collector-grade Cyber-Tarot SVG illustration (`260x154`)
 * using pure SVG DOM nodes (`createElementNS`), including crimson-gold Stage Boss art.
 */
export function createTarotIllustration(card: EventCard): SVGSVGElement {
  const h = hashStr(card.id + card.title);
  const theme = pickTarotTheme(card, h);
  const uid = `t-${h.toString(36)}-${++artSvgUidSeq}`;
  const isBoss = theme.motif === "boss";

  const svg = svgEl("svg", {
    viewBox: "0 0 260 154",
    class: isBoss ? "tarot-svg tarot-svg--boss" : "tarot-svg",
    "aria-hidden": "true",
  });

  const defs = svgEl("defs");
  const bgGrad = svgEl("linearGradient", {
    id: `${uid}-bg`,
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1",
  });
  if (isBoss) {
    bgGrad.append(
      svgEl("stop", { offset: "0%", "stop-color": "#3b0714" }),
      svgEl("stop", { offset: "52%", "stop-color": "#1a0610" }),
      svgEl("stop", { offset: "100%", "stop-color": "#060409" })
    );
  } else {
    bgGrad.append(
      svgEl("stop", { offset: "0%", "stop-color": theme.bgTop }),
      svgEl("stop", { offset: "100%", "stop-color": theme.bgBot })
    );
  }

  const haloGrad = svgEl("radialGradient", {
    id: `${uid}-halo`,
    cx: "50%",
    cy: "50%",
    r: "54%",
  });
  haloGrad.append(
    svgEl("stop", {
      offset: "0%",
      "stop-color": theme.glow,
      "stop-opacity": isBoss ? "0.52" : "0.34",
    }),
    svgEl("stop", {
      offset: "58%",
      "stop-color": isBoss ? theme.accent : theme.glow,
      "stop-opacity": isBoss ? "0.18" : "0.08",
    }),
    svgEl("stop", {
      offset: "100%",
      "stop-color": theme.glow,
      "stop-opacity": "0",
    })
  );
  defs.append(bgGrad, haloGrad);
  svg.appendChild(defs);

  // Backdrop + atmospheric radial glow
  svg.append(
    svgEl("rect", {
      x: 0,
      y: 0,
      width: 260,
      height: 154,
      rx: 10,
      fill: `url(#${uid}-bg)`,
    }),
    svgEl("circle", {
      cx: 130,
      cy: 80,
      r: isBoss ? 86 : 72,
      fill: `url(#${uid}-halo)`,
    })
  );

  // Tarot filigrees & inner ornate border
  svg.append(
    svgEl("rect", {
      x: 6,
      y: 6,
      width: 248,
      height: 142,
      rx: 7,
      fill: "none",
      stroke: isBoss ? "#fb7185" : theme.accent,
      "stroke-opacity": isBoss ? "0.55" : "0.28",
      "stroke-width": isBoss ? "1.5" : "1",
    }),
    svgEl("rect", {
      x: 10,
      y: 10,
      width: 240,
      height: 134,
      rx: 5,
      fill: "none",
      stroke: theme.accent,
      "stroke-opacity": isBoss ? "0.42" : "0.14",
      "stroke-width": "0.9",
    }),
    svgEl("circle", {
      cx: 130,
      cy: 80,
      r: isBoss ? 52 : 48,
      fill: "none",
      stroke: theme.accent,
      "stroke-opacity": isBoss ? "0.38" : "0.18",
      "stroke-dasharray": isBoss ? "5 3" : "3 4",
    })
  );

  // Twinkling background embers / stars
  for (let i = 0; i < (isBoss ? 12 : 9); i++) {
    const sx = 18 + ((h >>> (i * 2)) % 224);
    const sy = 16 + (((h >>> (i * 3 + 1)) * 19) % 122);
    const sr = i % 3 === 0 ? 1.8 : 1.1;
    svg.appendChild(
      svgEl("circle", {
        cx: sx,
        cy: sy,
        r: sr,
        fill: i % 2 === 0 ? theme.accent : isBoss ? "#fb7185" : "#ffffff",
        opacity: isBoss ? "0.62" : "0.45",
      })
    );
  }

  // Central Motif Artwork
  const g = svgEl("g");
  switch (theme.motif) {
    case "boss": {
      // Converging crimson laser gate beams
      g.append(
        svgEl("polygon", {
          points: "20,144 92,30 102,30 44,144",
          fill: "#b8332a",
          opacity: "0.22",
        }),
        svgEl("polygon", {
          points: "240,144 168,30 158,30 216,144",
          fill: "#b8332a",
          opacity: "0.22",
        }),
        // Crossed golden judgment halberds
        svgEl("line", {
          x1: 68,
          y1: 132,
          x2: 192,
          y2: 38,
          stroke: "#e2c280",
          "stroke-width": "2.2",
          opacity: "0.82",
        }),
        svgEl("line", {
          x1: 192,
          y1: 132,
          x2: 68,
          y2: 38,
          stroke: "#e2c280",
          "stroke-width": "2.2",
          opacity: "0.82",
        }),
        // Cyber-Colossus armored shoulders & horned monolith helm
        svgEl("path", {
          d: "M64,146 L78,100 L106,88 L130,98 L154,88 L182,100 L196,146 Z",
          fill: "#080c18",
          stroke: "#d84b3e",
          "stroke-width": "1.8",
        }),
        svgEl("polygon", {
          points: "96,52 106,28 118,50 130,32 142,50 154,28 164,52 156,94 130,108 104,94",
          fill: "#0e1324",
          stroke: "#e2c280",
          "stroke-width": "2",
        }),
        // Blazing All-Seeing Judgment Core Eye
        svgEl("polygon", {
          points: "108,72 130,58 152,72 130,86",
          fill: "#b8332a",
          stroke: "#f3ead6",
          "stroke-width": "1.6",
        }),
        svgEl("circle", {
          cx: 130,
          cy: 72,
          r: 7.5,
          fill: "#e2c280",
        }),
        svgEl("polygon", {
          points: "130,63 132.5,72 130,81 127.5,72",
          fill: "#05070e",
        }),
        // Corner hazard chevrons
        svgEl("polyline", {
          points: "16,28 16,16 28,16",
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "2",
        }),
        svgEl("polyline", {
          points: "244,28 244,16 232,16",
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "2",
        })
      );
      break;
    }
    case "mandala": {
      g.append(
        svgEl("polygon", {
          points: "130,30 172,102 88,102",
          fill: "none",
          stroke: theme.accent,
          "stroke-width": "1.6",
          opacity: "0.85",
        }),
        svgEl("polygon", {
          points: "130,124 172,52 88,52",
          fill: "none",
          stroke: theme.secondary,
          "stroke-width": "1.4",
          opacity: "0.7",
        }),
        svgEl("circle", {
          cx: 130,
          cy: 77,
          r: 16,
          fill: theme.bgBot,
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("circle", {
          cx: 130,
          cy: 77,
          r: 6,
          fill: theme.accent,
        })
      );
      break;
    }
    case "constellation": {
      const nodes: Array<[number, number]> = [
        [88, 96],
        [114, 62],
        [130, 36],
        [152, 68],
        [176, 48],
        [164, 104],
      ];
      g.append(
        svgEl("polyline", {
          points: "88,96 114,62 130,36 152,68 176,48",
          fill: "none",
          stroke: theme.accent,
          "stroke-width": "1.8",
        }),
        svgEl("line", {
          x1: 114,
          y1: 62,
          x2: 164,
          y2: 104,
          stroke: theme.secondary,
          "stroke-width": "1.3",
          "stroke-dasharray": "3 3",
        })
      );
      for (const [nx, ny] of nodes) {
        g.append(
          svgEl("circle", {
            cx: nx,
            cy: ny,
            r: 5,
            fill: theme.bgBot,
            stroke: theme.accent,
            "stroke-width": "1.8",
          }),
          svgEl("circle", { cx: nx, cy: ny, r: 2.2, fill: "#ffffff" })
        );
      }
      break;
    }
    case "lightning": {
      g.append(
        svgEl("polygon", {
          points: "138,26 104,80 130,80 118,128 160,68 134,68",
          fill: theme.accent,
          opacity: "0.9",
        }),
        svgEl("circle", {
          cx: 130,
          cy: 78,
          r: 36,
          fill: "none",
          stroke: theme.secondary,
          "stroke-width": "1.6",
        })
      );
      break;
    }
    case "oasis": {
      g.append(
        svgEl("circle", {
          cx: 130,
          cy: 56,
          r: 22,
          fill: theme.secondary,
          opacity: "0.85",
        }),
        svgEl("path", {
          d: "M96,92 L164,92 L154,120 C152,126 108,126 106,120 Z",
          fill: theme.bgBot,
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M162,96 C174,96 174,112 160,112",
          fill: "none",
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M120,82 Q124,70 118,60 M132,82 Q136,68 130,56 M144,82 Q148,70 142,60",
          fill: "none",
          stroke: "#ffffff",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
          opacity: "0.75",
        })
      );
      break;
    }
    case "monolith": {
      g.append(
        svgEl("polygon", {
          points: "130,28 162,48 162,108 130,126 98,108 98,48",
          fill: theme.bgBot,
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("polyline", {
          points: "98,48 130,68 162,48",
          fill: "none",
          stroke: theme.accent,
          "stroke-width": "1.4",
        }),
        svgEl("line", {
          x1: 130,
          y1: 68,
          x2: 130,
          y2: 126,
          stroke: theme.secondary,
          "stroke-width": "1.6",
        })
      );
      break;
    }
    case "festival": {
      g.append(
        svgEl("polygon", {
          points: "60,140 112,34 128,34 94,140",
          fill: theme.secondary,
          opacity: "0.22",
        }),
        svgEl("polygon", {
          points: "200,140 148,34 132,34 166,140",
          fill: theme.accent,
          opacity: "0.24",
        }),
        svgEl("polygon", {
          points: "130,34 140,62 170,62 146,79 155,108 130,90 105,108 114,79 90,62 120,62",
          fill: theme.accent,
          stroke: "#ffffff",
          "stroke-width": "1.2",
        })
      );
      break;
    }
    case "tomb": {
      g.append(
        svgEl("path", {
          d: "M102,124 L102,64 C102,44 158,44 158,64 L158,124 Z",
          fill: "#161224",
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("line", {
          x1: 86,
          y1: 124,
          x2: 174,
          y2: 124,
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("circle", {
          cx: 130,
          cy: 72,
          r: 8,
          fill: theme.accent,
          opacity: "0.88",
        }),
        svgEl("line", {
          x1: 114,
          y1: 96,
          x2: 146,
          y2: 96,
          stroke: theme.secondary,
          "stroke-width": "1.6",
        })
      );
      break;
    }
    case "scales": {
      g.append(
        svgEl("line", {
          x1: 130,
          y1: 34,
          x2: 130,
          y2: 122,
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("line", {
          x1: 86,
          y1: 58,
          x2: 174,
          y2: 58,
          stroke: theme.accent,
          "stroke-width": "2",
        }),
        svgEl("polygon", {
          points: "86,58 72,92 100,92",
          fill: "none",
          stroke: theme.secondary,
          "stroke-width": "1.6",
        }),
        svgEl("polygon", {
          points: "174,58 160,92 188,92",
          fill: "none",
          stroke: theme.accent,
          "stroke-width": "1.6",
        })
      );
      break;
    }
    case "shield": {
      g.append(
        svgEl("path", {
          d: "M130,32 L166,46 L166,80 C166,104 148,118 130,126 C112,118 94,104 94,80 L94,46 Z",
          fill: theme.bgBot,
          stroke: theme.accent,
          "stroke-width": "2.2",
        }),
        svgEl("polygon", {
          points: "130,50 144,78 130,106 116,78",
          fill: theme.secondary,
          opacity: "0.8",
        })
      );
      break;
    }
    case "prism": {
      g.append(
        svgEl("polygon", {
          points: "130,32 170,114 90,114",
          fill: theme.bgBot,
          stroke: "#f3ead6",
          "stroke-width": "2",
        }),
        svgEl("line", {
          x1: 68,
          y1: 84,
          x2: 112,
          y2: 74,
          stroke: "#f3ead6",
          "stroke-width": "2",
        }),
        svgEl("line", {
          x1: 148,
          y1: 74,
          x2: 196,
          y2: 60,
          stroke: "#e2c280",
          "stroke-width": "2.2",
        }),
        svgEl("line", {
          x1: 150,
          y1: 80,
          x2: 196,
          y2: 78,
          stroke: "#7fd1c1",
          "stroke-width": "2.2",
        }),
        svgEl("line", {
          x1: 152,
          y1: 86,
          x2: 196,
          y2: 96,
          stroke: "#7fb2d8",
          "stroke-width": "2.2",
        })
      );
      break;
    }
  }
  svg.appendChild(g);

  // Arcana Roman numeral or Stage Boss header pill
  const roman = ROMAN_NUMERALS[h % ROMAN_NUMERALS.length]!;
  const numText = svgEl("text", {
    x: 130,
    y: 22,
    "text-anchor": "middle",
    fill: theme.accent,
    "font-size": isBoss ? "10" : "9.5",
    "font-weight": "800",
    "letter-spacing": isBoss ? "1.6" : "2",
    opacity: isBoss ? "0.96" : "0.82",
  });
  numText.textContent = isBoss ? "BOSS · GATEKEEPER" : `ARCANA · ${roman}`;
  svg.appendChild(numText);

  return svg;
}

export const createTarotIllustrationSvg = createTarotIllustration;

// ============================================================================
// COLLECTOR-GRADE 2.5D SHADOWBOX FELLOW PORTRAITS (bg / mid / fg PARALLAX)
// ============================================================================

interface PortraitAura {
  cTop: string;
  cMid: string;
  cBot: string;
  cRim: string;
  cSec: string;
}

const PORTRAIT_AURAS: Record<HoloRarity, PortraitAura> = {
  common: {
    cTop: "#0e1324",
    cMid: "#080c18",
    cBot: "#05070e",
    cRim: "#94a3b8",
    cSec: "#7fb2d8",
  },
  rare: {
    cTop: "#111b32",
    cMid: "#090f1f",
    cBot: "#05070e",
    cRim: "#7fb2d8",
    cSec: "#c9a45c",
  },
  phantom: {
    cTop: "#0c1f21",
    cMid: "#080f18",
    cBot: "#05070e",
    cRim: "#c9a45c",
    cSec: "#7fd1c1",
  },
  legendary: {
    cTop: "#1f150a",
    cMid: "#0d0b12",
    cBot: "#05070e",
    cRim: "#e2c280",
    cSec: "#d8863e",
  },
};

const PILLAR_SEC_ACCENTS: Record<BuildPillarId, string> = {
  berserk: "#d8863e",
  drama: "#d84b3e",
  hoarder: "#7fb2d8",
  guardian: "#7fd1c1",
};

type KnownAccessoryId =
  | "qin_crown"
  | "cyber_visor"
  | "anc_headphones"
  | "yixing_teapot"
  | "melon_shades"
  | "overload_halo";

type KnownFoilTint = "gold" | "cyan" | "violet" | "emerald";

const FOIL_TINT_AURAS: Record<KnownFoilTint, PortraitAura> = {
  gold: {
    cTop: "#1f1608",
    cMid: "#0e0c10",
    cBot: "#05070e",
    cRim: "#e2c280",
    cSec: "#c9a45c",
  },
  cyan: {
    cTop: "#0b1c2d",
    cMid: "#081120",
    cBot: "#05070e",
    cRim: "#7fb2d8",
    cSec: "#7fd1c1",
  },
  violet: {
    cTop: "#1d120a",
    cMid: "#0d0c16",
    cBot: "#05070e",
    cRim: "#d8863e",
    cSec: "#e2c280",
  },
  emerald: {
    cTop: "#091f1c",
    cMid: "#071116",
    cBot: "#05070e",
    cRim: "#7fd1c1",
    cSec: "#c9a45c",
  },
};

function normalizeAccessoryId(
  accessoryId?: string | null
): KnownAccessoryId | null {
  if (
    accessoryId === "qin_crown" ||
    accessoryId === "cyber_visor" ||
    accessoryId === "anc_headphones" ||
    accessoryId === "yixing_teapot" ||
    accessoryId === "melon_shades" ||
    accessoryId === "overload_halo"
  ) {
    return accessoryId;
  }
  return null;
}

function normalizeFoilTint(foilTint?: string | null): KnownFoilTint | null {
  if (
    foilTint === "gold" ||
    foilTint === "cyan" ||
    foilTint === "violet" ||
    foilTint === "emerald"
  ) {
    return foilTint;
  }
  return null;
}

function renderExplicitForegroundAccessory(
  fgLayer: SVGGElement,
  accessory: KnownAccessoryId,
  aura: PortraitAura,
  uid: string
): void {
  switch (accessory) {
    case "qin_crown": {
      // 始皇冕旒金冠 — Imperial Qin flat-top Mianliu crown + dangling jade-pearl strings + sovereign crest
      const leftStrings = [27, 32.5, 38, 43.5];
      const rightStrings = [76.5, 82, 87.5, 93];
      const beadColors = ["#e2c280", "#7fd1c1", "#f3ead6"];

      for (const sx of [...leftStrings, ...rightStrings]) {
        const distFromEdge = Math.abs(sx - 60);
        const yTop = 19.2 + (36 - distFromEdge) * 0.08;
        const yBot = yTop + 17.5 - (36 - distFromEdge) * 0.16;
        fgLayer.appendChild(
          svgEl("line", {
            x1: sx,
            y1: yTop,
            x2: sx,
            y2: yBot,
            stroke: "#c9a45c",
            "stroke-width": "0.95",
            opacity: "0.92",
          })
        );
        for (let b = 0; b < 3; b++) {
          const by = yTop + 4.4 + b * 5.6;
          if (by <= yBot + 0.6) {
            fgLayer.appendChild(
              svgEl("circle", {
                cx: sx,
                cy: by,
                r: b === 1 ? 1.55 : 1.35,
                fill: beadColors[(b + (sx < 60 ? 0 : 1)) % beadColors.length]!,
                stroke: "#080c18",
                "stroke-width": "0.35",
              })
            );
          }
        }
      }

      fgLayer.append(
        // Jade-tipped imperial hairpin
        svgEl("line", {
          x1: 31,
          y1: 27,
          x2: 89,
          y2: 27,
          stroke: "#c9a45c",
          "stroke-width": "2.1",
          "stroke-linecap": "round",
        }),
        svgEl("circle", {
          cx: 30.5,
          cy: 27,
          r: 2.2,
          fill: "#7fd1c1",
          stroke: "#f3ead6",
          "stroke-width": "0.9",
        }),
        svgEl("circle", {
          cx: 89.5,
          cy: 27,
          r: 2.2,
          fill: "#7fd1c1",
          stroke: "#f3ead6",
          "stroke-width": "0.9",
        }),
        // Sculpted dark-gold crown cap
        svgEl("path", {
          d: "M40,30.5 C41,21.5 79,21.5 80,30.5 L78,34 Q60,30.8 42,34 Z",
          fill: "#0e1324",
          stroke: "#c9a45c",
          "stroke-width": "1.5",
        }),
        svgEl("path", {
          d: "M43.5,29.5 Q60,26.5 76.5,29.5",
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "1.3",
        }),
        // Flat-top imperial mortarboard
        svgEl("polygon", {
          points: "23.5,18.5 60,12 96.5,18.5 88,23.5 60,19.5 32,23.5",
          fill: "#080c18",
          stroke: "#e2c280",
          "stroke-width": "1.6",
          "stroke-linejoin": "round",
        }),
        // Cinnabar imperial ribbon down center of crown board
        svgEl("polygon", {
          points: "53,13.4 60,12.3 67,13.4 63.2,19.4 60,19.1 56.8,19.4",
          fill: "#b8332a",
          opacity: "0.94",
        }),
        // Sovereign front dragon-jade medallion
        svgEl("polygon", {
          points: "60,22.2 63.6,26.8 60,31.4 56.4,26.8",
          fill: "#e2c280",
          stroke: "#f3ead6",
          "stroke-width": "0.8",
        }),
        svgEl("circle", {
          cx: 60,
          cy: 26.8,
          r: 1.45,
          fill: "#7fd1c1",
        }),
        // Golden sovereign sparkle crest above crown
        svgEl("polygon", {
          points: "60,2.4 61.6,5.6 64.8,7 61.6,8.4 60,11.4 58.4,8.4 55.2,7 58.4,5.6",
          fill: "#f3ead6",
        })
      );
      break;
    }

    case "cyber_visor": {
      // 赛博全息目镜 — Luminous wrap-around HUD visor with T4 // OK scan-ticks
      const hudText = svgEl("text", {
        x: 71.5,
        y: 55.6,
        "text-anchor": "middle",
        fill: "#e2c280",
        "font-size": "4.3",
        "font-weight": "900",
        "letter-spacing": "0.25",
      });
      hudText.textContent = "T4//OK";

      fgLayer.append(
        // Winged cyber temple mounts
        svgEl("polygon", {
          points: "30,47 36,46 37,57.5 31.5,55",
          fill: "#080c18",
          stroke: aura.cRim,
          "stroke-width": "1.2",
        }),
        svgEl("polygon", {
          points: "90,47 84,46 83,57.5 88.5,55",
          fill: "#080c18",
          stroke: aura.cRim,
          "stroke-width": "1.2",
        }),
        // Upper carbon brow bar
        svgEl("path", {
          d: "M33,47.5 Q60,42.2 87,47.5 L86,50 Q60,45 34,50 Z",
          fill: "#05070e",
          stroke: "#f3ead6",
          "stroke-width": "0.9",
        }),
        // Wrap-around shield lens
        svgEl("path", {
          d: "M34.5,48.6 Q60,44 85.5,48.6 L83,59.8 Q70,63.2 60,58.3 Q50,63.2 37,59.8 Z",
          fill: `url(#${uid}-vis)`,
          "fill-opacity": "0.86",
          stroke: "#f3ead6",
          "stroke-width": "1.2",
        }),
        // Diagonal specular slash
        svgEl("polygon", {
          points: "40.5,48 46.5,47.3 42.5,59.6 37.8,59",
          fill: "#f3ead6",
          opacity: "0.52",
        }),
        // Left HUD targeting reticle
        svgEl("circle", {
          cx: 49.5,
          cy: 54.2,
          r: 3.7,
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "1",
          "stroke-dasharray": "2.4 1.6",
        }),
        svgEl("circle", {
          cx: 49.5,
          cy: 54.2,
          r: 1,
          fill: "#e2c280",
        }),
        // Right HUD scan-ticks + high-contrast T4//OK readout plaque
        svgEl("rect", {
          x: 62.2,
          y: 51.5,
          width: 18.6,
          height: 5.5,
          rx: 1.5,
          fill: "#05070e",
          "fill-opacity": "0.78",
        }),
        svgEl("line", {
          x1: 63.5,
          y1: 50.6,
          x2: 80,
          y2: 50.6,
          stroke: "#f3ead6",
          "stroke-width": "0.85",
          opacity: "0.85",
        }),
        svgEl("line", {
          x1: 65,
          y1: 58,
          x2: 79,
          y2: 58,
          stroke: aura.cRim,
          "stroke-width": "0.9",
          opacity: "0.9",
        }),
        hudText
      );
      break;
    }

    case "anc_headphones": {
      // 降噪头戴大耳罩 — Chunky studio ANC headphones + glowing mic boom + audio wave sparks
      fgLayer.append(
        svgEl("path", {
          d: "M25.5,52 C24.5,14.5 95.5,14.5 94.5,52",
          fill: "none",
          stroke: "#080c18",
          "stroke-width": "6",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M26.5,50 C25.5,16 94.5,16 93.5,50",
          fill: "none",
          stroke: aura.cRim,
          "stroke-width": "1.8",
        }),
        svgEl("path", {
          d: "M44,20.5 Q60,16.5 76,20.5",
          fill: "none",
          stroke: "#151d34",
          "stroke-width": "4",
          "stroke-linecap": "round",
        }),
        svgEl("rect", {
          x: 26,
          y: 43.5,
          width: 6.5,
          height: 22,
          rx: 3.2,
          fill: "#0e1324",
          stroke: "#64748b",
          "stroke-width": "1",
        }),
        svgEl("rect", {
          x: 87.5,
          y: 43.5,
          width: 6.5,
          height: 22,
          rx: 3.2,
          fill: "#0e1324",
          stroke: "#64748b",
          "stroke-width": "1",
        }),
        svgEl("rect", {
          x: 18.5,
          y: 42,
          width: 10,
          height: 25,
          rx: 4,
          fill: "#05070e",
          stroke: aura.cRim,
          "stroke-width": "1.6",
        }),
        svgEl("rect", {
          x: 91.5,
          y: 42,
          width: 10,
          height: 25,
          rx: 4,
          fill: "#05070e",
          stroke: aura.cRim,
          "stroke-width": "1.6",
        }),
        svgEl("ellipse", {
          cx: 23.5,
          cy: 54.5,
          rx: 2.1,
          ry: 6.4,
          fill: "none",
          stroke: "#7fb2d8",
          "stroke-width": "1.2",
        }),
        svgEl("ellipse", {
          cx: 96.5,
          cy: 54.5,
          rx: 2.1,
          ry: 6.4,
          fill: "none",
          stroke: "#7fb2d8",
          "stroke-width": "1.2",
        }),
        svgEl("path", {
          d: "M24,65.5 Q33,74.5 51,71.2",
          fill: "none",
          stroke: "#cbd5e1",
          "stroke-width": "2.1",
          "stroke-linecap": "round",
        }),
        svgEl("rect", {
          x: 49.5,
          y: 68.8,
          width: 6.8,
          height: 4.4,
          rx: 2,
          fill: "#080c18",
          stroke: "#e2c280",
          "stroke-width": "1.3",
        }),
        svgEl("circle", {
          cx: 53,
          cy: 71,
          r: 1.1,
          fill: "#7fd1c1",
        }),
        svgEl("path", {
          d: "M14.5,49 Q11,54.5 14.5,60",
          fill: "none",
          stroke: aura.cRim,
          "stroke-width": "1.4",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M10.8,46 Q6.2,54.5 10.8,63",
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "1.2",
          "stroke-linecap": "round",
          opacity: "0.85",
        }),
        svgEl("path", {
          d: "M105.5,49 Q109,54.5 105.5,60",
          fill: "none",
          stroke: aura.cRim,
          "stroke-width": "1.4",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M109.2,46 Q113.8,54.5 109.2,63",
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "1.2",
          "stroke-linecap": "round",
          opacity: "0.85",
        })
      );
      break;
    }

    case "yixing_teapot": {
      // 茶水间紫砂壶 — Calm half-rim glasses + floating purple-clay teapot & rising celadon goji steam
      fgLayer.append(
        svgEl("rect", {
          x: 41.5,
          y: 50,
          width: 15.5,
          height: 9.8,
          rx: 3,
          fill: "#7fd1c1",
          "fill-opacity": "0.14",
          stroke: "#7fd1c1",
          "stroke-width": "1.2",
        }),
        svgEl("rect", {
          x: 63,
          y: 50,
          width: 15.5,
          height: 9.8,
          rx: 3,
          fill: "#7fd1c1",
          "fill-opacity": "0.14",
          stroke: "#7fd1c1",
          "stroke-width": "1.2",
        }),
        svgEl("path", {
          d: "M41,51.2 Q49.2,49 57.5,51.2",
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "2.1",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M62.5,51.2 Q70.8,49 79,51.2",
          fill: "none",
          stroke: "#e2c280",
          "stroke-width": "2.1",
          "stroke-linecap": "round",
        }),
        svgEl("line", {
          x1: 57,
          y1: 53.5,
          x2: 63,
          y2: 53.5,
          stroke: "#e2c280",
          "stroke-width": "1.5",
        }),
        svgEl("ellipse", {
          cx: 96.5,
          cy: 99.5,
          rx: 10.5,
          ry: 2.5,
          fill: "#7fd1c1",
          opacity: "0.32",
        }),
        svgEl("path", {
          d: "M89,90.5 C85.8,89.5 84.8,85.2 84,83.5 L86.4,82.8 C87.4,84.8 88.4,86.8 90.8,87.5 Z",
          fill: "#6b2b18",
          stroke: "#d8863e",
          "stroke-width": "0.95",
        }),
        svgEl("path", {
          d: "M103.5,86.8 C109.5,86.2 109.5,95.5 103,95",
          fill: "none",
          stroke: "#6b2b18",
          "stroke-width": "2.5",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M103.8,86.8 C108.6,86.4 108.6,95 103.2,94.6",
          fill: "none",
          stroke: "#d8863e",
          "stroke-width": "0.85",
          "stroke-linecap": "round",
        }),
        svgEl("ellipse", {
          cx: 96.5,
          cy: 91,
          rx: 8.8,
          ry: 7.3,
          fill: "#6b2b18",
          stroke: "#c9a45c",
          "stroke-width": "1.3",
        }),
        svgEl("path", {
          d: "M91,88.8 Q93.8,85.8 98.2,86.3",
          fill: "none",
          stroke: "#f3ead6",
          "stroke-width": "1.3",
          "stroke-linecap": "round",
          opacity: "0.72",
        }),
        svgEl("ellipse", {
          cx: 96.5,
          cy: 84,
          rx: 6.1,
          ry: 2.1,
          fill: "#7f341c",
          stroke: "#e2c280",
          "stroke-width": "1.1",
        }),
        svgEl("circle", {
          cx: 96.5,
          cy: 81.3,
          r: 1.75,
          fill: "#e2c280",
        }),
        svgEl("path", {
          d: "M92.5,79 Q89,74 93,69 Q96.5,64.5 92.8,60",
          fill: "none",
          stroke: "#7fd1c1",
          "stroke-width": "1.55",
          "stroke-linecap": "round",
          opacity: "0.9",
        }),
        svgEl("path", {
          d: "M99.5,78.5 Q103,73.5 99,68.5 Q96,64 100.5,59.5",
          fill: "none",
          stroke: "#f3ead6",
          "stroke-width": "1.35",
          "stroke-linecap": "round",
          opacity: "0.78",
        }),
        svgEl("ellipse", {
          cx: 91.5,
          cy: 72.2,
          rx: 2.1,
          ry: 1.25,
          transform: "rotate(-24 91.5 72.2)",
          fill: "#d84b3e",
          stroke: "#e2c280",
          "stroke-width": "0.55",
        }),
        svgEl("ellipse", {
          cx: 100.5,
          cy: 66.8,
          rx: 1.9,
          ry: 1.15,
          transform: "rotate(22 100.5 66.8)",
          fill: "#d84b3e",
          stroke: "#e2c280",
          "stroke-width": "0.55",
        })
      );
      break;
    }

    case "melon_shades": {
      // 前排吃瓜墨镜 — Stepped pixel Deal-With-It dark shades + floating watermelon wedge
      const melonGroup = svgEl("g", {
        transform: "rotate(-15 99.5 90)",
      });
      melonGroup.append(
        svgEl("path", {
          d: "M88,85 A11.8,11.8 0 0,0 111.6,85 Z",
          fill: "#2f6b55",
          stroke: "#7fd1c1",
          "stroke-width": "1.2",
        }),
        svgEl("path", {
          d: "M90,85 A9.8,9.8 0 0,0 109.6,85 Z",
          fill: "#f3ead6",
        }),
        svgEl("path", {
          d: "M91.5,85 A8.3,8.3 0 0,0 108.1,85 Z",
          fill: "#d84b3e",
        }),
        svgEl("circle", { cx: 96, cy: 88.4, r: 0.95, fill: "#080c18" }),
        svgEl("circle", { cx: 99.8, cy: 90.3, r: 0.95, fill: "#080c18" }),
        svgEl("circle", { cx: 103.6, cy: 88.4, r: 0.95, fill: "#080c18" }),
        svgEl("circle", { cx: 99.8, cy: 87.1, r: 0.85, fill: "#080c18" }),
        svgEl("line", {
          x1: 93.5,
          y1: 86.1,
          x2: 106,
          y2: 86.1,
          stroke: "#f3ead6",
          "stroke-width": "0.85",
          opacity: "0.7",
        })
      );

      fgLayer.append(
        svgEl("rect", {
          x: 35,
          y: 49,
          width: 50,
          height: 3,
          fill: "#05070e",
          stroke: "#f3ead6",
          "stroke-width": "0.9",
        }),
        svgEl("polygon", {
          points: "38,51.4 58,51.4 58,57.4 55.5,57.4 55.5,60 40.5,60 40.5,57.4 38,57.4",
          fill: "#05070e",
          stroke: aura.cRim,
          "stroke-width": "1.15",
        }),
        svgEl("polygon", {
          points: "62,51.4 82,51.4 82,57.4 79.5,57.4 79.5,60 64.5,60 64.5,57.4 62,57.4",
          fill: "#05070e",
          stroke: aura.cRim,
          "stroke-width": "1.15",
        }),
        svgEl("polygon", {
          points: "42,52.6 45.4,52.6 42.6,58.3 39.8,58.3",
          fill: "#f3ead6",
          opacity: "0.94",
        }),
        svgEl("polygon", {
          points: "46.8,52.6 49,52.6 46.4,58.3 44.4,58.3",
          fill: "#f3ead6",
          opacity: "0.94",
        }),
        svgEl("polygon", {
          points: "66,52.6 69.4,52.6 66.6,58.3 63.8,58.3",
          fill: "#f3ead6",
          opacity: "0.94",
        }),
        svgEl("polygon", {
          points: "70.8,52.6 73,52.6 70.4,58.3 68.4,58.3",
          fill: "#f3ead6",
          opacity: "0.94",
        }),
        melonGroup
      );
      break;
    }

    case "overload_halo": {
      // 429 算力警报环 — Crimson-gold dashed 429 lightning halo arc + glowing AR scouter monocle
      const badgeText = svgEl("text", {
        x: 60,
        y: 12.2,
        "text-anchor": "middle",
        fill: "#e2c280",
        "font-size": "6.6",
        "font-weight": "900",
        "letter-spacing": "0.4",
      });
      badgeText.textContent = "429";

      fgLayer.append(
        svgEl("path", {
          d: "M19,45 A41.5,39 0 1,1 101,45",
          fill: "none",
          stroke: "#d84b3e",
          "stroke-width": "2.4",
          "stroke-dasharray": "7 4",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M24,44 A36.5,34 0 1,1 96,44",
          fill: "none",
          stroke: "#c9a45c",
          "stroke-width": "1.3",
          "stroke-dasharray": "3.2 2.8",
        }),
        svgEl("polygon", {
          points: "22,24 16,32 21,32 18,40 26,30 21,30",
          fill: "#e2c280",
          stroke: "#b8332a",
          "stroke-width": "0.65",
        }),
        svgEl("polygon", {
          points: "98,24 104,32 99,32 102,40 94,30 99,30",
          fill: "#e2c280",
          stroke: "#b8332a",
          "stroke-width": "0.65",
        }),
        svgEl("rect", {
          x: 44,
          y: 4.5,
          width: 32,
          height: 10.8,
          rx: 2.5,
          fill: "#1a080a",
          stroke: "#d84b3e",
          "stroke-width": "1.4",
        }),
        badgeText,
        svgEl("rect", {
          x: 33.5,
          y: 50.5,
          width: 5.8,
          height: 7.8,
          rx: 1.8,
          fill: "#12080c",
          stroke: "#d84b3e",
          "stroke-width": "1.2",
        }),
        svgEl("rect", {
          x: 39,
          y: 48,
          width: 19.5,
          height: 12.4,
          rx: 2.8,
          fill: "#b8332a",
          "fill-opacity": "0.32",
          stroke: "#e2c280",
          "stroke-width": "1.65",
        }),
        svgEl("polyline", {
          points: "41.5,55.2 44.5,55.2 46,51.8 48,57.4 50,53.2 52,55.2 56,55.2",
          fill: "none",
          stroke: "#f3ead6",
          "stroke-width": "1.15",
          "stroke-linejoin": "round",
        })
      );
      break;
    }
  }
}

const SKIN_PALETTES: ReadonlyArray<[string, string]> = [
  ["#fef3c7", "#f5cfa0"],
  ["#ffedd5", "#eab896"],
  ["#f8e7dc", "#e2b6a2"],
  ["#e5eaf5", "#bcc6de"],
  ["#e8f5ef", "#bcdac9"],
];

const HAIR_PALETTES: ReadonlyArray<[string, string, string]> = [
  ["#334155", "#0f172a", "#94a3b8"],
  ["#243554", "#0c1428", "#7fb2d8"],
  ["#175952", "#072222", "#7fd1c1"],
  ["#9a5b1e", "#361906", "#e2c280"],
  ["#8c2d26", "#2b0b0b", "#e2a288"],
  ["#e8ecf2", "#94a3b8", "#f3ead6"],
  ["#4a3b2a", "#17110b", "#c9a45c"],
];

const JACKET_PALETTES: ReadonlyArray<[string, string]> = [
  ["#1d3b66", "#091428"],
  ["#134e48", "#071d1d"],
  ["#8f541a", "#261306"],
  ["#5c4324", "#17110a"],
  ["#7d2620", "#220909"],
  ["#28344a", "#0b101d"],
  ["#1c4b66", "#081928"],
];

export function createFellowPortraitSvg(opts: {
  seed: string;
  trustLevel: number;
  rarity: HoloRarity;
  pillar?: BuildPillarId | null;
  accessoryId?:
    | "qin_crown"
    | "cyber_visor"
    | "anc_headphones"
    | "yixing_teapot"
    | "melon_shades"
    | "overload_halo"
    | string
    | null;
  foilTint?: "gold" | "cyan" | "violet" | "emerald" | string | null;
}): SVGSVGElement {
  const explicitAccessory = normalizeAccessoryId(opts.accessoryId);
  const customTint = normalizeFoilTint(opts.foilTint);
  const h = hashStr(opts.seed || "fellow");
  const uidHash = hashStr(
    `${opts.seed || "fellow"}|${opts.rarity}|${opts.pillar ?? "none"}|${explicitAccessory ?? "auto"}|${customTint ?? "base"}`
  );
  const baseAura = customTint ? FOIL_TINT_AURAS[customTint] : PORTRAIT_AURAS[opts.rarity];
  const aura: PortraitAura =
    !customTint && opts.pillar
      ? { ...baseAura, cSec: PILLAR_SEC_ACCENTS[opts.pillar] }
      : baseAura;
  const uid = `fp-${uidHash.toString(36)}-${opts.rarity[0]}-${++artSvgUidSeq}`;
  const isHighTier =
    opts.trustLevel >= 3 || opts.rarity === "legendary" || opts.rarity === "phantom";

  const svg = svgEl("svg", {
    viewBox: "0 0 120 120",
    preserveAspectRatio: "xMidYMid meet",
    class: "fellow-avatar-svg",
    "aria-hidden": "true",
  });
  if (explicitAccessory) {
    svg.setAttribute("data-accessory", explicitAccessory);
  }
  if (customTint) {
    svg.setAttribute("data-foil-tint", customTint);
  }

  const [skinHi, skinShadow] = SKIN_PALETTES[(h >>> 3) % SKIN_PALETTES.length]!;
  const [hairMid, hairDark, hairSpec] = HAIR_PALETTES[(h >>> 6) % HAIR_PALETTES.length]!;
  const [jacketHi, jacketDark] = JACKET_PALETTES[h % JACKET_PALETTES.length]!;

  // Gradient definitions
  const defs = svgEl("defs");

  const bgGrad = svgEl("linearGradient", {
    id: `${uid}-bg`,
    x1: "0",
    y1: "0",
    x2: "0.35",
    y2: "1",
  });
  bgGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": aura.cTop }),
    svgEl("stop", { offset: "55%", "stop-color": aura.cMid }),
    svgEl("stop", { offset: "100%", "stop-color": aura.cBot })
  );

  const nebulaGrad = svgEl("radialGradient", {
    id: `${uid}-neb`,
    cx: "50%",
    cy: "44%",
    r: "52%",
  });
  nebulaGrad.append(
    svgEl("stop", {
      offset: "0%",
      "stop-color": aura.cRim,
      "stop-opacity": isHighTier || customTint ? "0.42" : "0.24",
    }),
    svgEl("stop", {
      offset: "55%",
      "stop-color": aura.cSec,
      "stop-opacity": customTint ? "0.18" : "0.12",
    }),
    svgEl("stop", {
      offset: "100%",
      "stop-color": aura.cBot,
      "stop-opacity": "0",
    })
  );

  const jacketGrad = svgEl("linearGradient", {
    id: `${uid}-jkt`,
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1",
  });
  jacketGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": jacketHi }),
    svgEl("stop", { offset: "100%", "stop-color": jacketDark })
  );

  const hairGrad = svgEl("linearGradient", {
    id: `${uid}-hair`,
    x1: "0",
    y1: "0",
    x2: "0.2",
    y2: "1",
  });
  hairGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": hairMid }),
    svgEl("stop", { offset: "100%", "stop-color": hairDark })
  );

  const skinGrad = svgEl("linearGradient", {
    id: `${uid}-skin`,
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1",
  });
  skinGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": skinHi }),
    svgEl("stop", { offset: "100%", "stop-color": skinShadow })
  );

  const visorGrad = svgEl("linearGradient", {
    id: `${uid}-vis`,
    x1: "0",
    y1: "0",
    x2: "1",
    y2: "0.4",
  });
  visorGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": aura.cRim }),
    svgEl("stop", { offset: "55%", "stop-color": aura.cSec }),
    svgEl("stop", { offset: "100%", "stop-color": "#ffffff" })
  );

  defs.append(bgGrad, nebulaGrad, jacketGrad, hairGrad, skinGrad, visorGrad);
  svg.appendChild(defs);

  // Oversized static bleed backdrop so extreme aspect ratios & parallax never show gaps
  svg.appendChild(
    svgEl("rect", {
      x: -110,
      y: -60,
      width: 340,
      height: 240,
      fill: `url(#${uid}-bg)`,
    })
  );

  // ==========================================================================
  // LAYER 1: DEEP CYBER-SANCTUARY & SACRED HALO (`data-parallax="bg"`)
  // ==========================================================================
  const bgLayer = svgEl("g", { "data-parallax": "bg" });

  bgLayer.append(
    svgEl("circle", {
      cx: 60,
      cy: 50,
      r: 62,
      fill: `url(#${uid}-neb)`,
    }),
    // Perspective cyber-grid horizon floor
    svgEl("line", {
      x1: -40,
      y1: 88,
      x2: 160,
      y2: 88,
      stroke: aura.cRim,
      "stroke-opacity": "0.18",
      "stroke-width": "0.8",
    }),
    svgEl("line", {
      x1: -40,
      y1: 102,
      x2: 160,
      y2: 102,
      stroke: aura.cRim,
      "stroke-opacity": "0.14",
      "stroke-width": "0.8",
    }),
    svgEl("line", {
      x1: 60,
      y1: 72,
      x2: -10,
      y2: 132,
      stroke: aura.cSec,
      "stroke-opacity": "0.16",
      "stroke-width": "0.8",
    }),
    svgEl("line", {
      x1: 60,
      y1: 72,
      x2: 130,
      y2: 132,
      stroke: aura.cSec,
      "stroke-opacity": "0.16",
      "stroke-width": "0.8",
    }),
    // Upper sky PCB / constellation traces
    svgEl("polyline", {
      points: "8,24 22,24 30,32",
      fill: "none",
      stroke: aura.cRim,
      "stroke-opacity": "0.34",
      "stroke-width": "1",
    }),
    svgEl("circle", { cx: 30, cy: 32, r: 1.8, fill: aura.cRim, opacity: "0.55" }),
    svgEl("polyline", {
      points: "112,20 98,20 90,28",
      fill: "none",
      stroke: aura.cSec,
      "stroke-opacity": "0.34",
      "stroke-width": "1",
    }),
    svgEl("circle", { cx: 90, cy: 28, r: 1.8, fill: aura.cSec, opacity: "0.55" })
  );

  // Sacred / Tech Geometric Halo Crest behind head
  if (isHighTier || customTint) {
    bgLayer.append(
      svgEl("circle", {
        cx: 60,
        cy: 50,
        r: 44,
        fill: "none",
        stroke: aura.cRim,
        "stroke-width": opts.trustLevel >= 4 ? "1.8" : "1.25",
        "stroke-opacity": isHighTier ? "0.54" : "0.42",
      }),
      svgEl("circle", {
        cx: 60,
        cy: 50,
        r: 37,
        fill: "none",
        stroke: aura.cSec,
        "stroke-width": "1.1",
        "stroke-opacity": "0.46",
        "stroke-dasharray": "4 3",
      }),
      svgEl("polygon", {
        points: "60,3 66,16 60,12 54,16",
        fill: aura.cRim,
        opacity: isHighTier ? "0.75" : "0.52",
      }),
      svgEl("polygon", {
        points: "13,50 24,45 21,50 24,55",
        fill: aura.cRim,
        opacity: "0.6",
      }),
      svgEl("polygon", {
        points: "107,50 96,45 99,50 96,55",
        fill: aura.cRim,
        opacity: "0.6",
      })
    );
  } else {
    bgLayer.append(
      svgEl("polygon", {
        points: "60,12 94,31 94,69 60,88 26,69 26,31",
        fill: "none",
        stroke: aura.cRim,
        "stroke-width": "1",
        "stroke-opacity": "0.28",
      })
    );
  }

  svg.appendChild(bgLayer);

  // ==========================================================================
  // LAYER 2: ANIME / CYBERPUNK CHARACTER BUST (`data-parallax="mid"`)
  // ==========================================================================
  const midLayer = svgEl("g", { "data-parallax": "mid" });

  // High-tier Sovereign Mantle / High Collar Cloak Back
  if (isHighTier) {
    midLayer.append(
      svgEl("path", {
        d: "M12,126 L24,74 L42,66 L60,74 L78,66 L96,74 L108,126 Z",
        fill: "#090c18",
        stroke: aura.cRim,
        "stroke-width": "1.2",
        "stroke-opacity": "0.65",
      })
    );
  }

  // Back Hair Silhouette (4 distinct anime styles)
  const hairStyle = (h >>> 4) % 4;
  if (hairStyle === 0) {
    // Spiky Cyber-Coder
    midLayer.appendChild(
      svgEl("polygon", {
        points: "30,62 24,46 34,42 29,28 44,31 52,18 62,27 74,19 78,31 92,29 86,43 96,48 89,62",
        fill: `url(#${uid}-hair)`,
      })
    );
  } else if (hairStyle === 1) {
    // Swept Samurai / Long Twin Locks
    midLayer.appendChild(
      svgEl("path", {
        d: "M28,84 C26,56 32,24 60,24 C88,24 94,56 92,84 C84,74 80,62 78,52 L42,52 C40,62 36,74 28,84 Z",
        fill: `url(#${uid}-hair)`,
      })
    );
  } else if (hairStyle === 2) {
    // Rounded Tech-Bob Silhouette
    midLayer.appendChild(
      svgEl("path", {
        d: "M31,70 C27,44 37,23 60,23 C83,23 93,44 89,70 Z",
        fill: `url(#${uid}-hair)`,
      })
    );
  } else {
    // Windswept Asymmetric Crest
    midLayer.appendChild(
      svgEl("path", {
        d: "M32,64 C30,38 42,22 63,21 C82,20 95,34 93,58 L85,68 L35,68 Z",
        fill: `url(#${uid}-hair)`,
      })
    );
  }

  // Sculpted Techwear Jacket, Shoulder Armor & Glowing Lapels
  midLayer.append(
    svgEl("path", {
      d: "M15,126 C18,90 35,79 60,79 C85,79 102,90 105,126 Z",
      fill: `url(#${uid}-jkt)`,
      stroke: aura.cRim,
      "stroke-width": "1",
      "stroke-opacity": "0.5",
    }),
    // Dark inner cyber-bodysuit V-insert
    svgEl("polygon", {
      points: "46,80 60,112 74,80",
      fill: "#080b14",
    }),
    // Glowing techwear collar & chest core emblem
    svgEl("polyline", {
      points: "38,83 47,77 60,104 73,77 82,83",
      fill: "none",
      stroke: aura.cRim,
      "stroke-width": "1.8",
      "stroke-linejoin": "round",
    }),
    svgEl("polygon", {
      points: "60,95 64,101 60,107 56,101",
      fill: aura.cRim,
    }),
    // Shoulder pauldron cyber seams
    svgEl("path", {
      d: "M23,110 L35,90 L44,94",
      fill: "none",
      stroke: aura.cSec,
      "stroke-width": "1.3",
      "stroke-opacity": "0.75",
    }),
    svgEl("path", {
      d: "M97,110 L85,90 L76,94",
      fill: "none",
      stroke: aura.cSec,
      "stroke-width": "1.3",
      "stroke-opacity": "0.75",
    })
  );

  // Neck + Chin Cast Shadow
  midLayer.append(
    svgEl("rect", {
      x: 53,
      y: 69,
      width: 14,
      height: 15,
      rx: 5,
      fill: skinShadow,
    }),
    svgEl("path", {
      d: "M53,73 Q60,79 67,73 L67,78 Q60,82 53,78 Z",
      fill: "#0f172a",
      opacity: "0.24",
    })
  );

  // Headphones / Cyber Comms Earpieces (for half of personas or SR+, skipped when explicit fg headgear owns ears/crown)
  const skipMidHeadset =
    explicitAccessory === "anc_headphones" ||
    explicitAccessory === "qin_crown" ||
    explicitAccessory === "overload_halo";
  if (!skipMidHeadset && ((h & 1) === 0 || opts.rarity === "rare")) {
    midLayer.append(
      svgEl("path", {
        d: "M33,54 C33,24 87,24 87,54",
        fill: "none",
        stroke: "#1e293b",
        "stroke-width": "4.2",
      }),
      svgEl("path", {
        d: "M34,52 C34,25 86,25 86,52",
        fill: "none",
        stroke: aura.cRim,
        "stroke-width": "1.6",
      }),
      svgEl("rect", {
        x: 27,
        y: 46,
        width: 9,
        height: 19,
        rx: 4.5,
        fill: "#0f172a",
        stroke: aura.cRim,
        "stroke-width": "1.4",
      }),
      svgEl("rect", {
        x: 84,
        y: 46,
        width: 9,
        height: 19,
        rx: 4.5,
        fill: "#0f172a",
        stroke: aura.cRim,
        "stroke-width": "1.4",
      })
    );
  } else {
    // Subtle anime ears
    midLayer.append(
      svgEl("circle", { cx: 36, cy: 55, r: 4.2, fill: skinShadow }),
      svgEl("circle", { cx: 84, cy: 55, r: 4.2, fill: skinShadow })
    );
  }

  // Sculpted Anime Jawline & Face
  midLayer.append(
    svgEl("path", {
      d: "M37,48 C37,31 83,31 83,48 C83,62 73,74 60,76 C47,74 37,62 37,48 Z",
      fill: `url(#${uid}-skin)`,
    }),
    // Subtle nose highlight & shadow tick
    svgEl("path", {
      d: "M60,55 L58.5,60.5 L61,61",
      fill: "none",
      stroke: "#644736",
      "stroke-width": "1.2",
      "stroke-linecap": "round",
      opacity: "0.48",
    }),
    // Cheek cyber-tattoo / warm blush ticks
    svgEl("line", {
      x1: 42,
      y1: 61,
      x2: 47,
      y2: 60,
      stroke: aura.cSec,
      "stroke-width": "1.3",
      opacity: "0.55",
    }),
    svgEl("line", {
      x1: 78,
      y1: 61,
      x2: 73,
      y2: 60,
      stroke: aura.cSec,
      "stroke-width": "1.3",
      opacity: "0.55",
    })
  );

  // Expressive Mouth Archetypes
  const mouthStyle = (h >>> 11) % 3;
  if (mouthStyle === 0) {
    // Confident smirk
    midLayer.appendChild(
      svgEl("path", {
        d: "M53,66.5 Q60,71 67.5,65.5",
        fill: "none",
        stroke: "#1e1b2e",
        "stroke-width": "1.9",
        "stroke-linecap": "round",
      })
    );
  } else if (mouthStyle === 1) {
    // Bright open anime grin
    midLayer.appendChild(
      svgEl("path", {
        d: "M54,66 L66,66 C65.5,71 54.5,71 54,66 Z",
        fill: "#d86b63",
        stroke: "#1e1b2e",
        "stroke-width": "1.4",
      })
    );
  } else {
    // Calm stoic master smile
    midLayer.appendChild(
      svgEl("path", {
        d: "M55,67 Q60,69.5 65,67",
        fill: "none",
        stroke: "#1e1b2e",
        "stroke-width": "1.8",
        "stroke-linecap": "round",
      })
    );
  }

  // Expressive Anime Eyes (rendered on mid layer so fg visors/glasses float in front!)
  const leftEyeX = 49.5;
  const rightEyeX = 70.5;
  for (const ex of [leftEyeX, rightEyeX]) {
    midLayer.append(
      // Crisp upper eyelash arch
      svgEl("path", {
        d: `M${ex - 5.5},52.5 Q${ex},49.5 ${ex + 5.5},52.5`,
        fill: "none",
        stroke: "#0f172a",
        "stroke-width": "2.1",
        "stroke-linecap": "round",
      }),
      // Iris & pupil
      svgEl("circle", { cx: ex, cy: 55.2, r: 3.6, fill: "#0f172a" }),
      svgEl("circle", { cx: ex, cy: 55.6, r: 2.3, fill: aura.cRim }),
      svgEl("circle", { cx: ex, cy: 55.2, r: 1.2, fill: "#060810" }),
      // Specular white catchlight
      svgEl("circle", { cx: ex - 1.2, cy: 53.9, r: 1.05, fill: "#ffffff" })
    );
  }

  // Eyebrows
  midLayer.append(
    svgEl("path", {
      d: "M44,47.5 Q49.5,45.5 54.5,47.5",
      fill: "none",
      stroke: hairDark,
      "stroke-width": "1.6",
      "stroke-linecap": "round",
    }),
    svgEl("path", {
      d: "M65.5,47.5 Q70.5,45.5 76,47.5",
      fill: "none",
      stroke: hairDark,
      "stroke-width": "1.6",
      "stroke-linecap": "round",
    })
  );

  // Layered Anime Front Hair Bangs & Specular Hair Halo
  midLayer.append(
    svgEl("path", {
      d: "M35,51 C34,31 46,24 60,24 C74,24 86,31 85,51 C81,41 75,38 70,45 C66,37 59,36 55,46 C50,38 42,40 35,51 Z",
      fill: `url(#${uid}-hair)`,
    }),
    // Anime hair specular angel-ring highlight
    svgEl("path", {
      d: "M43,36 Q60,31 77,36",
      fill: "none",
      stroke: hairSpec,
      "stroke-width": "2",
      "stroke-linecap": "round",
      opacity: "0.42",
    }),
    // Rim light contour on upper crest
    svgEl("path", {
      d: "M37,43 C40,28 50,24 62,24",
      fill: "none",
      stroke: aura.cRim,
      "stroke-width": "1.2",
      "stroke-linecap": "round",
      opacity: "0.68",
    })
  );

  svg.appendChild(midLayer);

  // ==========================================================================
  // LAYER 3: FOREGROUND 2.5D VISOR, CROWN & HOLO RUNES (`data-parallax="fg"`)
  // ==========================================================================
  const fgLayer = svgEl("g", { "data-parallax": "fg" });

  if (explicitAccessory) {
    renderExplicitForegroundAccessory(fgLayer, explicitAccessory, aura, uid);
  } else {
    const opticStyle = (h >>> 9) % 4;
    if (opticStyle === 0) {
      // Wrap-Around Holographic Cyber Visor Shield
      fgLayer.append(
        svgEl("path", {
          d: "M38,49 Q60,45 82,49 L80,59.5 Q60,63 40,59.5 Z",
          fill: `url(#${uid}-vis)`,
          opacity: "0.84",
          stroke: "#ffffff",
          "stroke-width": "1",
        }),
        // Diagonal specular lens slash
        svgEl("polygon", {
          points: "46,48.5 53,48 48,60 42,59.5",
          fill: "#ffffff",
          opacity: "0.55",
        }),
        // HUD crosshair tick
        svgEl("line", {
          x1: 68,
          y1: 54,
          x2: 75,
          y2: 54,
          stroke: "#ffffff",
          "stroke-width": "1.2",
        })
      );
    } else if (opticStyle === 1) {
      // Luminous Half-Rim Architect Glasses
      fgLayer.append(
        svgEl("rect", {
          x: 41.5,
          y: 49.5,
          width: 16,
          height: 10.5,
          rx: 3.5,
          fill: aura.cRim,
          "fill-opacity": "0.14",
          stroke: aura.cRim,
          "stroke-width": "1.7",
        }),
        svgEl("rect", {
          x: 62.5,
          y: 49.5,
          width: 16,
          height: 10.5,
          rx: 3.5,
          fill: aura.cRim,
          "fill-opacity": "0.14",
          stroke: aura.cRim,
          "stroke-width": "1.7",
        }),
        svgEl("line", {
          x1: 57.5,
          y1: 54,
          x2: 62.5,
          y2: 54,
          stroke: aura.cRim,
          "stroke-width": "1.6",
        }),
        svgEl("line", {
          x1: 44,
          y1: 58,
          x2: 49,
          y2: 51,
          stroke: "#ffffff",
          "stroke-width": "1.2",
          opacity: "0.6",
        })
      );
    } else if (opticStyle === 2) {
      // Tactical AR Scouter Monocle over Left Eye
      fgLayer.append(
        svgEl("rect", {
          x: 39.5,
          y: 48.5,
          width: 19,
          height: 12,
          rx: 3,
          fill: aura.cSec,
          "fill-opacity": "0.28",
          stroke: aura.cRim,
          "stroke-width": "1.6",
        }),
        svgEl("line", {
          x1: 42,
          y1: 54.5,
          x2: 47,
          y2: 54.5,
          stroke: "#ffffff",
          "stroke-width": "1.1",
        })
      );
    }

    // Sovereign Laurel / Astral Crown for Lv.3 & T4
    if (opts.trustLevel >= 4) {
      fgLayer.append(
        svgEl("polygon", {
          points: "42,27 47,13 55,21 60,9 65,21 73,13 78,27",
          fill: "#e2c280",
          stroke: "#f3ead6",
          "stroke-width": "1.3",
        }),
        svgEl("polygon", {
          points: "60,13 62.6,18 60,23 57.4,18",
          fill: "#f3ead6",
        })
      );
    } else if (opts.trustLevel === 3) {
      fgLayer.append(
        svgEl("polygon", {
          points: "32,34 23,24 35,27",
          fill: aura.cRim,
          opacity: "0.9",
        }),
        svgEl("polygon", {
          points: "88,34 97,24 85,27",
          fill: aura.cRim,
          opacity: "0.9",
        })
      );
    }
  }

  // Foreground Floating 2.5D Holo-Sparks (counter-shift dramatically on tilt!)
  const hasCornerProp =
    explicitAccessory === "yixing_teapot" || explicitAccessory === "melon_shades";
  const sparkCoords: Array<[number, number, number]> = [
    [19, 34, 4.2],
    [101, 30, 3.8],
    [22, 76, 3.2],
    [99, 78, 3.6],
  ];
  sparkCoords.forEach(([sx, sy, sz], idx) => {
    if (!isHighTier && !customTint && idx > 1) return;
    if (hasCornerProp && idx === 3) return;
    fgLayer.appendChild(
      svgEl("polygon", {
        points: `${sx},${sy - sz} ${sx + sz * 0.42},${sy - sz * 0.42} ${sx + sz},${sy} ${sx + sz * 0.42},${sy + sz * 0.42} ${sx},${sy + sz} ${sx - sz * 0.42},${sy + sz * 0.42} ${sx - sz},${sy} ${sx - sz * 0.42},${sy - sz * 0.42}`,
        fill: idx % 2 === 0 ? aura.cRim : "#f3ead6",
        opacity: "0.85",
      })
    );
  });

  svg.appendChild(fgLayer);

  return svg;
}

export function createFellowPortraitElement(opts: {
  username: string;
  avatarSeed?: string;
  avatarUrl?: string | null;
  trustLevel: number;
  rarity: HoloRarity;
  pillar?: BuildPillarId | null;
  accessoryId?:
    | "qin_crown"
    | "cyber_visor"
    | "anc_headphones"
    | "yixing_teapot"
    | "melon_shades"
    | "overload_halo"
    | string
    | null;
  foilTint?: "gold" | "cyan" | "violet" | "emerald" | string | null;
}): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "fellow-portrait";
  const normAcc = normalizeAccessoryId(opts.accessoryId);
  const normTint = normalizeFoilTint(opts.foilTint);
  if (normAcc) {
    wrap.dataset.accessory = normAcc;
  }
  if (normTint) {
    wrap.dataset.foilTint = normTint;
  }
  if (opts.pillar) {
    wrap.dataset.pillar = opts.pillar;
  }

  const appendSvgFallback = () => {
    wrap.replaceChildren(
      createFellowPortraitSvg({
        seed: opts.avatarSeed || opts.username,
        trustLevel: opts.trustLevel,
        rarity: opts.rarity,
        pillar: opts.pillar ?? null,
        accessoryId: opts.accessoryId,
        foilTint: opts.foilTint,
      })
    );
  };

  // Legacy flat SVG data URIs (e.g. mock profiles) upgrade to full 3-plane 2.5D shadowbox art
  const hasExternalAvatar =
    Boolean(opts.avatarUrl) && !opts.avatarUrl!.startsWith("data:image/svg+xml");

  if (hasExternalAvatar && opts.avatarUrl) {
    const baseSvg = createFellowPortraitSvg({
      seed: opts.avatarSeed || opts.username,
      trustLevel: opts.trustLevel,
      rarity: opts.rarity,
      pillar: opts.pillar ?? null,
      accessoryId: opts.accessoryId,
      foilTint: opts.foilTint,
    });
    baseSvg.classList.add("fellow-portrait__layer", "fellow-portrait__layer--bg");

    const midGroup = baseSvg.querySelector('[data-parallax="mid"]');
    const fgGroup = baseSvg.querySelector('[data-parallax="fg"]');
    const defsClone = baseSvg.querySelector("defs")?.cloneNode(true) as SVGDefsElement | undefined;

    const fgSvg = svgEl("svg", {
      viewBox: "0 0 120 120",
      preserveAspectRatio: "xMidYMid meet",
      class: "fellow-avatar-svg fellow-portrait__layer fellow-portrait__layer--fg",
      "aria-hidden": "true",
    });
    if (defsClone) {
      const idMap = new Map<string, string>();
      for (const defNode of Array.from(defsClone.querySelectorAll("[id]"))) {
        const oldId = defNode.getAttribute("id");
        if (oldId) {
          const newId = `${oldId}-fg`;
          idMap.set(oldId, newId);
          defNode.setAttribute("id", newId);
        }
      }
      fgSvg.appendChild(defsClone);
      if (fgGroup) {
        fgSvg.appendChild(fgGroup);
      }
      if (idMap.size > 0) {
        for (const el of Array.from(fgSvg.querySelectorAll("*"))) {
          for (const attr of Array.from(el.attributes)) {
            if (attr.value.includes("url(#")) {
              const updated = attr.value.replace(/url\(#([^)]+)\)/g, (full, refId: string) => {
                const mapped = idMap.get(refId);
                return mapped ? `url(#${mapped})` : full;
              });
              if (updated !== attr.value) {
                el.setAttribute(attr.name, updated);
              }
            }
          }
        }
      }
    } else if (fgGroup) {
      fgSvg.appendChild(fgGroup);
    }

    const img = document.createElement("img");
    img.className = "fellow-portrait__img fellow-portrait__img--framed";
    img.dataset.parallax = "mid";
    img.alt = `@${opts.username}`;
    let settled = false;
    const handleLoad = () => {
      if (settled) return;
      settled = true;
      if (img.naturalWidth <= 16 || img.naturalHeight <= 16) {
        img.hidden = true;
      } else {
        midGroup?.remove();
      }
    };
    img.addEventListener("load", handleLoad, { once: true });
    img.addEventListener(
      "error",
      () => {
        if (settled) return;
        settled = true;
        appendSvgFallback();
      },
      { once: true }
    );
    img.src = opts.avatarUrl;
    if (img.complete && img.naturalWidth > 0) {
      handleLoad();
    }

    wrap.append(baseSvg, img, fgSvg);
  } else {
    appendSvgFallback();
  }

  return wrap;
}

// ============================================================================
// v2.0 UNIFIED HOLO-CARD BUILDERS WITH ETCHED PHOTOLITHOGRAPHY MOVE CRESTS
// ============================================================================

export const ARCHETYPE_SIGNATURE_MAP: Readonly<
  Record<ArchetypeId, { pillar: BuildPillarId; signatureCardKind: CombatCardKind }>
> = {
  arch_3am_warlord: { pillar: "berserk", signatureCardKind: "espresso" },
  arch_vibe_allin: { pillar: "berserk", signatureCardKind: "strike" },
  arch_wheel_forger: { pillar: "berserk", signatureCardKind: "repeater" },
  arch_iced_americano: { pillar: "berserk", signatureCardKind: "espresso" },
  arch_300floor_king: { pillar: "drama", signatureCardKind: "duel" },
  arch_melon_rep: { pillar: "drama", signatureCardKind: "melon" },
  arch_redlog_alchemist: { pillar: "drama", signatureCardKind: "storm429" },
  arch_edge_walker: { pillar: "drama", signatureCardKind: "duel" },
  arch_wool_radar: { pillar: "hoarder", signatureCardKind: "steal" },
  arch_relay_bodhisattva: { pillar: "hoarder", signatureCardKind: "melon" },
  arch_heirloom_vps: { pillar: "hoarder", signatureCardKind: "vps_shield" },
  arch_429_router: { pillar: "hoarder", signatureCardKind: "unplug" },
  arch_qin_warden: { pillar: "guardian", signatureCardKind: "qin_ward" },
  arch_pantry_immortal: { pillar: "guardian", signatureCardKind: "peach" },
  arch_spoonfeed_guru: { pillar: "guardian", signatureCardKind: "peach" },
  arch_sandbox_pass: { pillar: "guardian", signatureCardKind: "qin_ward" },
};

const PILLAR_DEFAULT_SIGNATURE: Readonly<Record<BuildPillarId, CombatCardKind>> = {
  berserk: "strike",
  drama: "duel",
  hoarder: "steal",
  guardian: "qin_ward",
};

const HOLO_RARITY_LABELS: Readonly<Record<HoloRarity, string>> = {
  common: "R",
  rare: "SR",
  phantom: "SSR",
  legendary: "UR",
};

const PICTOGRAPH_STRIP_RE =
  /[\p{Extended_Pictographic}\p{Emoji_Presentation}\u2600-\u2604\u2607-\u27BF\uFE0E\uFE0F]/gu;

function stripPictographs(text: string): string {
  return text.replace(PICTOGRAPH_STRIP_RE, "").replace(/\s{2,}/g, " ").trim();
}

function isKnownArchetypeId(val?: string | null): val is ArchetypeId {
  return Boolean(val && Object.prototype.hasOwnProperty.call(ARCHETYPE_SIGNATURE_MAP, val));
}

function isKnownPillarId(val?: string | null): val is BuildPillarId {
  return val === "berserk" || val === "drama" || val === "hoarder" || val === "guardian";
}

export function resolveWheelSignature(
  wheel: Pick<WheelDef, "id" | "archetypeId" | "pillar" | "tags" | "fellow">
): {
  pillar: BuildPillarId;
  signatureCardKind: CombatCardKind;
} {
  const archCandidate = wheel.archetypeId ?? wheel.fellow?.archetypeId ?? null;
  if (isKnownArchetypeId(archCandidate)) {
    const entry = ARCHETYPE_SIGNATURE_MAP[archCandidate];
    const overridePillar = wheel.pillar ?? wheel.fellow?.pillar;
    return {
      pillar: isKnownPillarId(overridePillar) ? overridePillar : entry.pillar,
      signatureCardKind: entry.signatureCardKind,
    };
  }

  const explicitPillar = wheel.pillar ?? wheel.fellow?.pillar ?? null;
  if (isKnownPillarId(explicitPillar)) {
    return {
      pillar: explicitPillar,
      signatureCardKind: PILLAR_DEFAULT_SIGNATURE[explicitPillar],
    };
  }

  const primaryTag = wheel.tags[0];
  let inferredPillar: BuildPillarId = "berserk";
  if (primaryTag === "baipiao") {
    inferredPillar = "hoarder";
  } else if (primaryTag === "moyu") {
    inferredPillar = "guardian";
  } else if (primaryTag === "opensource") {
    inferredPillar = hashStr(wheel.id) % 2 === 0 ? "drama" : "guardian";
  } else if (primaryTag === "hardcore") {
    inferredPillar = hashStr(wheel.id) % 2 === 0 ? "berserk" : "drama";
  }

  return {
    pillar: inferredPillar,
    signatureCardKind: PILLAR_DEFAULT_SIGNATURE[inferredPillar],
  };
}

export type HoloCardSizeVariant =
  | "default"
  | "rail"
  | "stage"
  | "jumbo"
  | "enemy"
  | "compact";

export interface HoloCardBuildOptions {
  showQuote?: boolean;
  interactive?: boolean;
  reducedMotion?: boolean;
  isRemote?: boolean;
  isHero?: boolean;
  restRemaining?: number;
  size?: HoloCardSizeVariant;
  pillar?: BuildPillarId;
  signatureCardKind?: CombatCardKind;
  showCrestWatermark?: boolean;
  showPortraitCrest?: boolean;
  rarityLabelMap?: Partial<Record<HoloRarity, string>>;
  onHandle?: (handle: HoloTiltHandle) => void;
}

/**
 * Builds the unified v2.0 Black-Gold Silicon-Wafer Holo-Card DOM element
 * with embedded photolithography signature-move crest (`createEtchedCrestSvg`),
 * 4-pillar seal badge (`狂/破/奇/镇`), 2.5D shadowbox portrait, and optical foil rig.
 */
export function buildHoloCardElement(
  wheel: WheelDef,
  cleanupBucket?: Array<() => void>,
  opts?: HoloCardBuildOptions
): HTMLElement {
  const starLevel: 1 | 2 | 3 =
    wheel.starLevel === 3 ? 3 : wheel.starLevel === 2 ? 2 : 1;
  const foilTint = normalizeFoilTint(wheel.foilTint ?? wheel.fellow?.foilTint);
  const accessoryId = wheel.accessoryId ?? wheel.fellow?.accessoryId;
  const swornPartners = wheel.swornPartners ?? wheel.fellow?.swornPartners ?? [];
  const assistCount = Math.max(
    0,
    Math.trunc(wheel.assistCount ?? wheel.fellow?.assistCount ?? 0)
  );

  const resolvedSig = resolveWheelSignature(wheel);
  const pillar: BuildPillarId = opts?.pillar ?? resolvedSig.pillar;
  const signatureCardKind: CombatCardKind =
    opts?.signatureCardKind ?? resolvedSig.signatureCardKind;

  const cardEl = document.createElement("article");
  cardEl.className = "holo-card";
  if (foilTint) {
    cardEl.classList.add(`holo-tint-${foilTint}`);
  }
  cardEl.dataset.rarity = wheel.rarity;
  cardEl.dataset.star = String(starLevel);
  cardEl.dataset.pillar = pillar;
  cardEl.dataset.signatureKind = signatureCardKind;

  if (opts?.size && opts.size !== "default") {
    cardEl.dataset.size = opts.size;
  }
  if (opts?.isHero) {
    cardEl.dataset.hero = "true";
  }
  const restTurns = Math.max(0, Math.trunc(opts?.restRemaining ?? 0));
  if (restTurns > 0) {
    cardEl.dataset.rest = String(restTurns);
    cardEl.classList.add("is-resting");
  }

  const foilEl = document.createElement("div");
  foilEl.className = "holo-card__foil";
  foilEl.setAttribute("aria-hidden", "true");

  const glareEl = document.createElement("div");
  glareEl.className = "holo-card__glare";
  glareEl.setAttribute("aria-hidden", "true");

  // Silicon-wafer photolithography crest watermark behind inner card content
  let crestWrap: HTMLElement | null = null;
  if (opts?.showCrestWatermark !== false) {
    crestWrap = document.createElement("div");
    crestWrap.className = "holo-card__crest";
    crestWrap.setAttribute("aria-hidden", "true");
    crestWrap.appendChild(createEtchedCrestSvg(signatureCardKind, pillar));
  }

  const inner = document.createElement("div");
  inner.className = "holo-card__inner";

  const topRow = document.createElement("div");
  topRow.className = "holo-card__top";

  const topLeft = document.createElement("div");
  topLeft.className = "holo-top-left";

  if (opts?.isHero) {
    const heroTag = document.createElement("span");
    heroTag.className = "holo-hero-tag";
    heroTag.textContent = "CORE";
    topLeft.appendChild(heroTag);
  }

  const pillarBadge = document.createElement("span");
  pillarBadge.className = "holo-pillar-badge";
  pillarBadge.dataset.pillar = pillar;
  pillarBadge.textContent = PILLAR_SEAL_CHARS[pillar];
  pillarBadge.title = BUILD_PILLAR_MAP[pillar].label;
  pillarBadge.setAttribute("aria-label", BUILD_PILLAR_MAP[pillar].label);

  const rarityBadge = document.createElement("span");
  rarityBadge.className = "holo-rarity-badge";
  rarityBadge.textContent =
    opts?.rarityLabelMap?.[wheel.rarity] ?? HOLO_RARITY_LABELS[wheel.rarity];

  const starPips = document.createElement("span");
  starPips.className = "holo-star-pips";
  starPips.setAttribute("aria-label", `${starLevel} Star Rating`);
  starPips.textContent = "★".repeat(starLevel);

  topLeft.append(pillarBadge, rarityBadge, starPips);

  const serialSpan = document.createElement("span");
  serialSpan.className = "holo-serial";
  const baseSerial = stripPictographs(wheel.fellow?.serialNo || wheel.code);
  serialSpan.textContent = opts?.isRemote ? `Cloud · ${baseSerial}` : baseSerial;

  topRow.append(topLeft, serialSpan);

  const portraitFrame = document.createElement("div");
  portraitFrame.className = "holo-portrait-frame";

  const username = stripPictographs(
    wheel.fellow?.username || wheel.author?.username || "linuxdo_lao"
  );
  const trustLevel = wheel.fellow?.trustLevel ?? wheel.author?.trustLevel ?? 2;
  const portraitEl = createFellowPortraitElement({
    username,
    avatarSeed: wheel.fellow?.avatarSeed || `${wheel.id}:${username}`,
    avatarUrl: wheel.fellow?.avatarUrl ?? null,
    trustLevel,
    rarity: wheel.rarity,
    pillar,
    accessoryId,
    foilTint,
  });

  const lvTag = document.createElement("span");
  lvTag.className = "holo-lv-tag";
  lvTag.textContent = `Lv.${trustLevel}`;

  portraitFrame.append(portraitEl, lvTag);

  if (opts?.showPortraitCrest !== false) {
    const portraitCrest = document.createElement("span");
    portraitCrest.className = "holo-portrait-crest";
    portraitCrest.setAttribute("aria-hidden", "true");
    portraitCrest.appendChild(createEtchedCrestSvg(signatureCardKind, pillar));
    portraitFrame.appendChild(portraitCrest);
  }

  if (swornPartners.length > 0 || assistCount > 0) {
    const metaStrip = document.createElement("div");
    metaStrip.className = "holo-meta-strip";

    if (swornPartners.length > 0) {
      const swornPill = document.createElement("span");
      swornPill.className = "holo-sworn-pill";
      const firstPartner = stripPictographs(swornPartners[0]!);
      swornPill.textContent =
        swornPartners.length > 1
          ? `Bond @${firstPartner}+${swornPartners.length - 1}`
          : `Bond @${firstPartner}`;
      metaStrip.appendChild(swornPill);
    }

    if (assistCount > 0) {
      const assistBadge = document.createElement("span");
      assistBadge.className = "holo-assist-badge";
      assistBadge.textContent = `Assists ${assistCount}`;
      metaStrip.appendChild(assistBadge);
    }

    portraitFrame.appendChild(metaStrip);
  }

  const identityDiv = document.createElement("div");
  identityDiv.className = "holo-identity";

  const titleH3 = document.createElement("h3");
  titleH3.className = "holo-title";
  titleH3.textContent = stripPictographs(wheel.name);

  const handleSpan = document.createElement("span");
  handleSpan.className = "holo-handle";
  handleSpan.textContent = `@${username}`;

  identityDiv.append(titleH3, handleSpan);

  const skillPill = document.createElement("div");
  skillPill.className = "holo-skill-pill";
  const baseSkill = stripPictographs(
    wheel.fellow?.shortSkill || wheel.shortSkill || wheel.desc.slice(0, 12)
  );
  const skillMainSpan = document.createElement("span");
  skillMainSpan.textContent = baseSkill;
  skillPill.appendChild(skillMainSpan);
  if (starLevel > 1) {
    const skillStarSpan = document.createElement("span");
    skillStarSpan.className = "holo-skill-star";
    skillStarSpan.textContent = ` · ★${starLevel}`;
    skillPill.appendChild(skillStarSpan);
  }

  inner.append(topRow, portraitFrame, identityDiv, skillPill);

  const quoteText = stripPictographs(wheel.fellow?.quote || wheel.quote || "");
  if (opts?.showQuote !== false && quoteText) {
    const quoteP = document.createElement("p");
    quoteP.className = "holo-quote";
    quoteP.textContent = `“${quoteText}”`;
    inner.appendChild(quoteP);
  }

  if (crestWrap) {
    cardEl.append(foilEl, glareEl, crestWrap, inner);
  } else {
    cardEl.append(foilEl, glareEl, inner);
  }

  if (restTurns > 0) {
    const restBadge = document.createElement("div");
    restBadge.className = "holo-rest-badge";
    restBadge.textContent = `Rest · ${restTurns} R`;
    cardEl.appendChild(restBadge);
  }

  const handle = attachHoloCardPhysics(cardEl, {
    rarity: wheel.rarity,
    starLevel,
    interactive: opts?.interactive !== false && restTurns === 0,
    reducedMotion: opts?.reducedMotion,
  });
  opts?.onHandle?.(handle);
  cleanupBucket?.push(() => handle.dispose());

  return cardEl;
}

/**
 * Convenience builder that renders a `ClashUnitSlot` (from `DuelMatchState` or `PublicFighterCombatView`)
 * directly into a v2.0 Black-Gold Silicon-Wafer `.holo-card` element for the 4-card Deployment Rail or Clash Stage.
 */
export function buildClashSlotHoloCardElement(
  slot: ClashUnitSlot,
  cleanupBucket?: Array<() => void>,
  opts?: HoloCardBuildOptions
): HTMLElement {
  const synthWheel: WheelDef = {
    id: slot.wheelId,
    name: slot.name,
    code: slot.code,
    rarity: slot.rarity,
    starLevel: slot.starLevel,
    tags: ["hardcore"],
    desc: slot.desc,
    shortSkill: slot.starLevel >= 2 && slot.star2Short ? slot.star2Short : slot.shortSkill,
    quote: slot.quote,
    archetypeId: slot.archetypeId,
    pillar: slot.pillar,
    accessoryId: slot.accessoryId,
    foilTint: slot.foilTint,
    swornPartners: slot.swornPartners,
    assistCount: slot.assistCount,
    fellow: {
      username: slot.handle,
      displayName: slot.name,
      trustLevel: slot.trustLevel,
      serialNo: slot.code,
      avatarSeed: slot.avatarSeed,
      avatarUrl: slot.avatarUrl ?? null,
      shortSkill: slot.starLevel >= 2 && slot.star2Short ? slot.star2Short : slot.shortSkill,
      quote: slot.quote,
      archetypeId: slot.archetypeId,
      pillar: slot.pillar,
      accessoryId: slot.accessoryId,
      foilTint: slot.foilTint,
      swornPartners: slot.swornPartners,
      assistCount: slot.assistCount,
    },
    evaluate: () => ({ triggered: false }),
  };

  return buildHoloCardElement(synthWheel, cleanupBucket, {
    ...opts,
    isHero: opts?.isHero ?? slot.isHero,
    restRemaining: opts?.restRemaining ?? slot.restRemaining,
    pillar: opts?.pillar ?? slot.pillar,
    signatureCardKind: opts?.signatureCardKind ?? slot.signatureCardKind,
  });
}

/**
 * Builds an obsidian-gold silicon-wafer face-down Holo-Card element (`createCardBackTalismanSvg`)
 * for simultaneous face-down Clash commits (`暗扣锁定`).
 */
export function createHoloCardBackElement(opts?: { label?: string }): HTMLElement {
  const cardEl = document.createElement("article");
  cardEl.className = "holo-card holo-card--back";
  if (opts?.label) {
    cardEl.setAttribute("aria-label", stripPictographs(opts.label));
  } else {
    cardEl.setAttribute("aria-hidden", "true");
  }
  cardEl.appendChild(createCardBackTalismanSvg());
  return cardEl;
}

