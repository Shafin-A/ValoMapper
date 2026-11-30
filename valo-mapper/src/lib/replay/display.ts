import {
  AGENT_ICON_CONFIGS,
  getAgentUltimateCost,
} from "@/lib/consts/configs/agent-icon/consts";
import {
  ADJUSTABLE_LINE_ABILITY_CONFIGS,
  DOUBLE_LINE_ABILITY_CONFIGS,
  LINE_ABILITY_CONFIGS,
  X_LINE_ABILITY_CONFIGS,
} from "@/lib/consts/configs/line-ability/consts";
import { WEAPONS } from "@/lib/consts";
import { formatTimeSinceRoundStart } from "@/lib/matches";
import {
  isAdjustableLineAbility,
  isArcAbility,
  isCurvableLineAbility,
  isDoubleLineAbility,
  isLineAbility,
  isXLineAbility,
  mToPixels,
} from "@/lib/utils";
import type { AbilityAction, ToolIconCanvas } from "@/lib/types";
import {
  REPLAY_ABILITY_SLOTS,
  type ReplayAbilityCasts,
  type ReplayAbilityCastTimes,
  type ReplayAbilityChargePoint,
  type ReplayAbilityChargeTimelines,
  type ReplayAbilitySlot,
  type ReplayCooldownWindow,
  type ReplayCooldowns,
  type ReplayFramePlayer,
  type ReplayUltimatePoint,
  type ReplayUtility,
} from "./types";

export const REPLAY_ABILITY_KEY_BY_SLOT: Record<ReplayAbilitySlot, string> = {
  Grenade: "C",
  Ability1: "Q",
  Ability2: "E",
  Ultimate: "X",
};

export type ReplayAbilityDisplay = {
  slot: ReplayAbilitySlot;
  key: string;
  name: string;
  src: string;
  action: AbilityAction;
  castTimeMs?: number;
  castTimesMs?: number[];
  chargeTimeline?: ReplayAbilityChargePoint[];
  charges?: number;
  ultimateTimeline?: ReplayUltimatePoint[];
  ultimateCost?: number;
  cooldowns?: ReplayCooldownWindow[];
};

export type ReplayAbilityState = {
  isUltimate: boolean;
  ultimatePoint?: ReplayUltimatePoint;
  ultimateCost: number;
  ultimatePoints: number;
  ultimateActive: boolean;
  ultimateReady: boolean;
  maxCharges: number;
  remaining: number;
  cooldown?: ReplayCooldownWindow;
  cooldownSeconds: number;
  depleted: boolean;
};

export type ReplayUtilityAbilityIcon = {
  id: string;
  name: string;
  src: string;
  action: AbilityAction;
  lobbyAction: AbilityAction;
};

const REPLAY_UTILITY_ABILITY_ICONS = new Map<string, ReplayUtilityAbilityIcon>(
  Object.values(AGENT_ICON_CONFIGS)
    .flatMap((abilities) =>
      abilities.flatMap(
        ({ id, name, src, action, replayAction, alternates = [] }) => [
          {
            id,
            name,
            src,
            action: replayAction ?? action,
            lobbyAction: action,
          },
          ...alternates.map((alternate) => ({
            id: alternate.id,
            name: alternate.name,
            src: alternate.src,
            action: alternate.replayAction ?? alternate.action,
            lobbyAction: alternate.action,
          })),
        ],
      ),
    )
    .map((ability) => [
      ability.id,
      {
        id: ability.id,
        name: ability.name,
        src: ability.src,
        action: ability.action,
        lobbyAction: ability.lobbyAction,
      },
    ]),
);

export const getReplayUtilityAbilityIcon = (
  abilityId?: string,
): ReplayUtilityAbilityIcon | null =>
  abilityId ? (REPLAY_UTILITY_ABILITY_ICONS.get(abilityId) ?? null) : null;

export const getReplayLineAbilityGeometry = (action: AbilityAction) => {
  if (isAdjustableLineAbility(action)) {
    const config = ADJUSTABLE_LINE_ABILITY_CONFIGS[action];
    return {
      replayYawOffset: 0,
      iconGap:
        config.iconPosition === "middle"
          ? 0
          : mToPixels(config.iconLineGap ?? 0),
      currentLength: config.replayLength
        ? mToPixels(config.replayLength)
        : undefined,
    };
  }
  if (isLineAbility(action)) {
    const config = LINE_ABILITY_CONFIGS[action];
    return {
      replayYawOffset: config.replayYawOffset ?? 0,
      iconGap:
        config.iconPosition === "middle"
          ? 0
          : mToPixels(config.iconLineGap ?? 0),
    };
  }
  if (isDoubleLineAbility(action)) {
    const config = DOUBLE_LINE_ABILITY_CONFIGS[action];
    return {
      replayYawOffset: 0,
      iconGap:
        config.iconPosition === "middle"
          ? 0
          : mToPixels(config.iconLineGap ?? 0),
    };
  }
  if (isXLineAbility(action)) {
    const config = X_LINE_ABILITY_CONFIGS[action];
    return { replayYawOffset: 0, iconGap: mToPixels(config.iconLineGap ?? 0) };
  }
  if (isCurvableLineAbility(action)) {
    return { replayYawOffset: 0, iconGap: 0 };
  }
  return null;
};

export const getReplayLineAbilityStyle = (action: AbilityAction) => {
  if (!isLineAbility(action)) {
    return null;
  }
  const config = LINE_ABILITY_CONFIGS[action];
  return {
    stroke: config.stroke,
    strokeWidth: config.strokeWidth,
    lineLength: config.lineLength,
  };
};

export const getReplayAbilityYawOffset = (
  action: AbilityAction,
): number | null => {
  const lineGeometry = getReplayLineAbilityGeometry(action);
  if (lineGeometry) {
    return lineGeometry.replayYawOffset ?? 0;
  }
  return isArcAbility(action) ? 0 : null;
};

export const getReplayAbilityDisplays = (
  agentName: string,
  casts: ReplayAbilityCasts = {},
  castTimes: ReplayAbilityCastTimes = {},
  chargeTimelines: ReplayAbilityChargeTimelines = {},
  ultimatePoints?: ReplayUltimatePoint[],
  cooldowns: ReplayCooldowns = {},
): ReplayAbilityDisplay[] => {
  const configs = AGENT_ICON_CONFIGS[agentName] ?? [];
  const ultimateCost = getAgentUltimateCost(agentName);

  return configs
    .filter(
      (ability) =>
        ability.slot === "Grenade" ||
        ability.slot === "Ability1" ||
        ability.slot === "Ability2" ||
        ability.slot === "Ultimate",
    )
    .map((ability) => {
      const slot = ability.slot as ReplayAbilitySlot;
      const times =
        castTimes[slot] ??
        (casts[slot] !== undefined ? [casts[slot]] : undefined);
      const isUltimate = slot === "Ultimate";

      return {
        slot,
        key: REPLAY_ABILITY_KEY_BY_SLOT[slot],
        name: ability.name,
        src: ability.src,
        action: ability.action,
        castTimeMs: times?.[0],
        castTimesMs: times,
        chargeTimeline: chargeTimelines[slot],
        charges: isUltimate ? ultimateCost : ability.charges,
        ultimateTimeline: isUltimate ? ultimatePoints : undefined,
        ultimateCost: isUltimate ? ultimateCost : undefined,
        cooldowns: cooldowns[slot],
      };
    });
};

const latestPointAt = <T extends { timeMs: number }>(
  points: T[] | undefined,
  currentTimeMs: number,
): T | undefined => {
  if (!points?.length) {
    return undefined;
  }

  for (let index = points.length - 1; index >= 0; index -= 1) {
    if (points[index].timeMs <= currentTimeMs) {
      return points[index];
    }
  }

  return points[0];
};

export const getReplayAbilityState = (
  ability: ReplayAbilityDisplay,
  currentTimeMs: number,
): ReplayAbilityState => {
  const castTimes =
    ability.castTimesMs ??
    (ability.castTimeMs !== undefined ? [ability.castTimeMs] : []);
  const usedCount = castTimes.filter(
    (timeMs) => timeMs <= currentTimeMs,
  ).length;
  const isUltimate = ability.slot === "Ultimate";
  const ultimatePoint = latestPointAt(
    ability.ultimateTimeline,
    currentTimeMs,
  );
  const ultimateCost = ability.ultimateCost ?? 0;
  let ultimatePoints = 0;
  if (ultimatePoint) {
    const limit = ultimateCost > 0 ? ultimateCost : ultimatePoint.points;
    ultimatePoints = Math.max(0, Math.min(limit, ultimatePoint.points));
  }
  const ultimateActive = ultimatePoint?.active ?? false;
  const ultimateReady =
    ultimateActive ||
    (ultimateCost > 0 ? ultimatePoints >= ultimateCost : ultimatePoints > 0);

  let maxCharges = ability.charges ?? 0;
  if (isUltimate) {
    maxCharges = ultimatePoint ? ultimateCost : 0;
  }

  const timelinePoint = latestPointAt(
    ability.chargeTimeline,
    currentTimeMs,
  );

  let remaining: number;
  if (isUltimate && ultimatePoint) {
    remaining = ultimateActive ? maxCharges : ultimatePoints;
  } else if (isUltimate) {
    remaining = Math.max(0, maxCharges - usedCount);
  } else if (timelinePoint) {
    const limit = maxCharges || timelinePoint.charges;
    remaining = Math.max(0, Math.min(limit, timelinePoint.charges));
  } else {
    remaining = Math.max(0, maxCharges - usedCount);
  }

  const cooldown = ability.cooldowns?.find(
    (window) =>
      window.startTimeMs <= currentTimeMs && currentTimeMs < window.endTimeMs,
  );
  const cooldownSeconds = cooldown
    ? Math.max(1, Math.ceil((cooldown.endTimeMs - currentTimeMs) / 1000))
    : 0;

  let depleted: boolean;
  if (cooldown) {
    depleted = !cooldown.recharge || maxCharges === 0 || remaining === 0;
  } else if (isUltimate && ultimatePoint) {
    depleted = !ultimateReady;
  } else if (timelinePoint || maxCharges > 0) {
    depleted = remaining === 0;
  } else {
    depleted = usedCount > 0;
  }

  return {
    isUltimate,
    ultimatePoint,
    ultimateCost,
    ultimatePoints,
    ultimateActive,
    ultimateReady,
    maxCharges,
    remaining,
    cooldown,
    cooldownSeconds,
    depleted,
  };
};

/**
 * Buy-phase utility placements are recorded as utility actors, not as ability
 * casts. Use their round-relative start times to mark the owning ability used.
 */
export const getReplayBuyPhaseUtilityCastTimes = ({
  agentName,
  utilities,
  ownerPuuid,
  buyEndTimeMs,
}: {
  agentName: string;
  utilities?: ReplayUtility[];
  ownerPuuid?: string;
  buyEndTimeMs?: number;
}): ReplayAbilityCastTimes => {
  if (!ownerPuuid || buyEndTimeMs === undefined) {
    return {};
  }

  const configs = AGENT_ICON_CONFIGS[agentName] ?? [];
  const result: ReplayAbilityCastTimes = {};

  for (const utility of utilities ?? []) {
    if (
      utility.ownerPuuid !== ownerPuuid ||
      utility.startTimeMs >= buyEndTimeMs
    ) {
      continue;
    }
    const abilityId = utility.abilityId;
    const config = abilityId
      ? configs.find((candidate) => candidate.id === abilityId)
      : undefined;
    if (!config) {
      continue;
    }
    const slot = config.slot as ReplayAbilitySlot;
    if (!REPLAY_ABILITY_SLOTS.includes(slot)) {
      continue;
    }
    result[slot] = [...(result[slot] ?? []), utility.startTimeMs];
  }

  for (const slot of REPLAY_ABILITY_SLOTS) {
    const times = result[slot];
    if (times) {
      result[slot] = [...new Set(times)].sort((a, b) => a - b);
    }
  }
  return result;
};

export const mergeReplayAbilityCastTimes = (
  serverTimes: ReplayAbilityCastTimes = {},
  utilityTimes: ReplayAbilityCastTimes = {},
  buyEndTimeMs?: number,
): ReplayAbilityCastTimes => {
  const merged: ReplayAbilityCastTimes = {};

  for (const slot of REPLAY_ABILITY_SLOTS) {
    const existing = serverTimes[slot] ?? [];
    const fromUtilities = utilityTimes[slot] ?? [];
    // A pre-buy cast record wins; utility actors are the fallback when the
    // replay does not record buy-phase casts.
    const hasPreBuyCast =
      buyEndTimeMs !== undefined &&
      existing.some((timeMs) => timeMs <= buyEndTimeMs);
    const times = hasPreBuyCast
      ? existing
      : [...existing, ...fromUtilities];
    if (times.length > 0) {
      merged[slot] = [...new Set(times)].sort((a, b) => a - b);
    }
  }

  return merged;
};

export const getWeaponImageSrc = (weaponId?: string) => {
  if (!weaponId?.trim()) {
    return null;
  }

  return `/weapons/${weaponId.trim().toUpperCase()}_killstream.png`;
};

/**
 * Riot weapon UUIDs mapped to lobby tool icon names. Keep aligned with the
 * server's weaponUUIDByFolder table and its melee id.
 */
const REPLAY_WEAPON_NAME_BY_ID: Record<string, string> = {
  "29A0CFAB-485B-F5D5-779A-B59F85E204A8": "classic",
  "9C82E19D-4575-0200-1A81-3EACF00CF872": "vandal",
  "EE8E8D15-496B-07AC-E5F6-8FAE5D4C7B1A": "phantom",
  "462080D1-4035-2937-7C09-27AA2A5C27A7": "spectre",
  "E336C6B8-418D-9340-D77F-7A9E4CFE0702": "sheriff",
  "42DA8CCC-40D5-AFFC-BEEC-15AA47B42EDA": "shorty",
  "1BAA85B4-4C70-1284-64BB-6481DFC3BB4E": "ghost",
  "A03B24D3-4319-996D-0F8C-94BBFBA1DFC7": "operator",
  "5F0AAF7A-4289-3998-D5FF-EB9A5CF7EF5C": "outlaw",
  "F7E1B454-4AD4-1063-EC0A-159E56B58941": "stinger",
  "44D4E95C-4157-0037-81B2-17841BF2E8E3": "frenzy",
  "410B2E0B-4CEB-1321-1727-20858F7F3477": "bandit",
  "4ADE7FAA-4CF1-8376-95EF-39884480959B": "guardian",
  "C4883E50-4494-202C-3EC3-6B8A9284F00B": "marshal",
  "8DB0A1BF-4A50-832A-4566-FAAAA6D250CA": "warden",
  "AE3DE142-4D85-2547-DD26-4E90BED35CF7": "bulldog",
  "910BE174-449B-C412-AB22-D0873436B21B": "bucky",
  "63E6C2B6-4A8E-869C-3D4C-E38355226584": "odin",
  "55D8A0F4-4274-CA67-FE2C-06AB45EFDF58": "ares",
  "EC845BF4-4F79-DDDA-A3DA-0DB3774B2794": "judge",
  "2F59173C-4BED-B6C3-2191-DEA9B58BE9C7": "knife",
};

const WEAPON_DIMENSIONS_BY_NAME = new Map(
  Object.values(WEAPONS)
    .flat()
    .map((weapon) => [
      weapon.name,
      { width: weapon.width, height: weapon.height },
    ]),
);

export type ReplayWeaponIcon = Pick<ToolIconCanvas, "name" | "width" | "height">;

export const getReplayWeaponIcon = (
  weaponId?: string,
): ReplayWeaponIcon | null => {
  if (!weaponId?.trim()) {
    return null;
  }

  const name = REPLAY_WEAPON_NAME_BY_ID[weaponId.trim().toUpperCase()];
  const dimensions = name ? WEAPON_DIMENSIONS_BY_NAME.get(name) : undefined;
  if (!name || !dimensions) {
    return null;
  }

  return { name, ...dimensions };
};

export const formatReplayTime = (timeMs: number) =>
  formatTimeSinceRoundStart(Math.max(0, timeMs));

export const isAbilityUsed = (
  ability: ReplayAbilityDisplay,
  currentTimeMs: number,
) =>
  ability.castTimeMs !== undefined && currentTimeMs >= ability.castTimeMs;

export const getPlayerHpTone = (hp: number, alive: boolean) => {
  if (!alive || hp <= 0) {
    return "text-slate-500";
  }

  if (hp <= 30) {
    return "text-rose-400";
  }

  if (hp <= 60) {
    return "text-amber-300";
  }

  return "text-emerald-300";
};

export const getPlayerHpBarColor = (hp: number, alive: boolean) => {
  if (!alive || hp <= 0) {
    return "bg-slate-600";
  }

  if (hp <= 30) {
    return "bg-rose-500";
  }

  if (hp <= 60) {
    return "bg-amber-400";
  }

  return "bg-emerald-400";
};

/**
 * A missing sample means the round has no data for that player yet, not that
 * they are dead: fall back to round stats and assume full health. Existing
 * samples are used as-is, so an absent item id means the player has none.
 */
export const getReplayPlayerState = (
  player: ReplayFramePlayer | null,
  fallback?: { credits: number; weaponId?: string; armorId?: string },
) => {
  if (!player) {
    return {
      hp: 100,
      alive: true,
      credits: fallback?.credits ?? 0,
      weaponId: fallback?.weaponId,
      armorId: fallback?.armorId,
      armorPoints: undefined,
    };
  }

  return {
    hp: player.hp,
    alive: player.alive,
    credits: player.credits,
    weaponId: player.weaponId,
    armorId: player.armorId,
    armorPoints: player.armorPoints,
  };
};

const REPLAY_ARMOR_BY_ID: Record<
  string,
  { label: string; value: number; src: string }
> = {
  "822bcab2-40a2-324e-c137-e09195ad7692": {
    label: "Heavy Shield",
    value: 50,
    src: "/tools/heavy_shield.webp",
  },
  "4dec83d5-4902-9ab3-bed6-a7a390761157": {
    label: "Light Shield",
    value: 25,
    src: "/tools/light_shield.webp",
  },
  "b1b9086d-41bd-a516-5d29-e3b34a6f1644": {
    label: "Regen Shield",
    value: 25,
    src: "/tools/regen_shield.webp",
  },
};

export const getReplayArmor = (armorId?: string) => {
  if (!armorId) {
    return null;
  }

  return REPLAY_ARMOR_BY_ID[armorId.toLowerCase()] ?? null;
};
