import { createHash, randomBytes } from 'node:crypto';

import { addDays, isDateOnly, type DateOnly } from '../../src/features/cycles/dateOnly';
import { calculateCycleInsights, type PeriodRecord } from '../../src/features/cycles/cycleEngine';

import {
  SHARE_PERMISSION_LEVELS,
  type SharePermissionLevel,
} from '../../src/features/partnerSharing/types.js';

export type ShareDailyLog = {
  date: string;
  mood?: string | null;
  symptoms?: string[];
  energy?: number | null;
};

export type ShareProjectionInput = {
  shareId: string;
  ownerId: string;
  profileId: string;
  ownerDisplayName: string;
  permissionLevel: SharePermissionLevel;
  cycleLengthPreference: number;
  periodLengthPreference: number;
  lastPeriodStartDate: string | null;
  periods: PeriodRecord[];
  dailyLogs: ShareDailyLog[];
  asOfDate: string;
};

export type SharedDay = {
  shareId: string;
  ownerId: string;
  profileId: string;
  permissionLevel: SharePermissionLevel;
  date: DateOnly;
  actualPeriod?: boolean;
  predictedPeriod?: boolean;
  fertileWindow?: boolean;
  ovulation?: boolean;
  mood?: string | null;
  symptoms?: string[];
  energy?: number | null;
};


export function resolveSourceOwnerAndProfile(
  data: Record<string, unknown> | undefined,
  fallbackProfileId?: string,
): { ownerId: string; profileId: string } | null {
  const ownerId = data?.ownerId;
  const profileId = data?.profileId ?? fallbackProfileId;
  if (typeof ownerId !== 'string' || !ownerId.trim()) return null;
  if (typeof profileId !== 'string' || !profileId.trim()) return null;
  return { ownerId, profileId };
}

export type ShareRelationship = {
  id: string;
  ownerId: string;
  partnerId: string;
};

export function getShareIdsForAccountDeletion(uid: string, shares: ShareRelationship[]): string[] {
  if (!uid.trim()) throw new Error('A signed-in account is required.');
  return [
    ...new Set(
      shares
        .filter((share) => share.ownerId === uid || share.partnerId === uid)
        .map((share) => share.id),
    ),
  ];
}

export function createInviteToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashInviteToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function isSharePermissionLevel(value: unknown): value is SharePermissionLevel {
  return (
    typeof value === 'string' && SHARE_PERMISSION_LEVELS.includes(value as SharePermissionLevel)
  );
}

function dateRange(start: string, end: string, maxDays = 120): string[] {
  if (!isDateOnly(start) || !isDateOnly(end) || end < start) return [];
  const result: string[] = [];
  let cursor = start;
  while (cursor <= end && result.length < maxDays) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return result;
}

function withinProjectionWindow(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

export function buildShareProjection(input: ShareProjectionInput): {
  summary: Record<string, unknown>;
  days: Record<string, SharedDay>;
} {
  if (!isDateOnly(input.asOfDate)) {
    throw new Error('asOfDate must be a valid YYYY-MM-DD date.');
  }
  if (!isSharePermissionLevel(input.permissionLevel)) {
    throw new Error('A valid share permission level is required.');
  }

  const insights = calculateCycleInsights({
    periods: input.periods,
    cycleLengthPreference: input.cycleLengthPreference,
    periodLengthPreference: input.periodLengthPreference,
    lastPeriodStartDate: input.lastPeriodStartDate,
    asOfDate: input.asOfDate,
  });
  const generalStatus =
    insights.phase === 'unknown'
      ? 'uncertain'
      : insights.phase === 'menstrual'
        ? 'period'
        : 'not-in-period';

  const summary: Record<string, unknown> = {
    shareId: input.shareId,
    ownerId: input.ownerId,
    profileId: input.profileId,
    ownerDisplayName: input.ownerDisplayName,
    permissionLevel: input.permissionLevel,
    asOfDate: input.asOfDate,
    phase: insights.phase,
    cycleDay: insights.cycleDay,
    generalStatus,
    confidence: insights.confidence,
    generatedAt: new Date().toISOString(),
  };

  if (input.permissionLevel !== 'BASIC') {
    summary.nextPeriodDate = insights.nextPeriodDate;
    summary.nextPeriodRange = insights.nextPeriodRange;
    summary.estimatedOvulationDate = insights.estimatedOvulationDate;
    summary.fertileWindow = insights.fertileWindow;
  }

  const days: Record<string, SharedDay> = {};
  if (input.permissionLevel === 'BASIC') {
    return { summary, days };
  }

  const windowStart = addDays(input.asOfDate, -730);
  const windowEnd = addDays(input.asOfDate, 365);
  const ensureDay = (date: string): SharedDay => {
    if (!days[date]) {
      days[date] = {
        shareId: input.shareId,
        ownerId: input.ownerId,
        profileId: input.profileId,
        permissionLevel: input.permissionLevel,
        date: date as DateOnly,
      };
    }
    return days[date];
  };

  for (const period of insights.actualPeriods) {
    const start = period.startDate < windowStart ? windowStart : period.startDate;
    const periodEnd = period.endDate ?? input.asOfDate;
    const end = periodEnd > windowEnd ? windowEnd : periodEnd;
    for (const date of dateRange(start, end)) {
      ensureDay(date).actualPeriod = true;
    }
  }

  if (insights.nextPeriodDate && insights.typicalPeriodLength) {
    const predictedEnd = addDays(
      insights.nextPeriodDate,
      Math.max(0, insights.typicalPeriodLength - 1),
    );
    for (const date of dateRange(insights.nextPeriodDate, predictedEnd)) {
      if (withinProjectionWindow(date, windowStart, windowEnd)) {
        ensureDay(date).predictedPeriod = true;
      }
    }
  }

  if (insights.fertileWindow) {
    for (const date of dateRange(insights.fertileWindow.start, insights.fertileWindow.end)) {
      if (withinProjectionWindow(date, windowStart, windowEnd)) {
        ensureDay(date).fertileWindow = true;
      }
    }
  }

  if (
    insights.estimatedOvulationDate &&
    withinProjectionWindow(insights.estimatedOvulationDate, windowStart, windowEnd)
  ) {
    ensureDay(insights.estimatedOvulationDate).ovulation = true;
  }

  if (input.permissionLevel === 'DETAILED') {
    for (const log of input.dailyLogs) {
      if (!isDateOnly(log.date) || !withinProjectionWindow(log.date, windowStart, windowEnd)) {
        continue;
      }
      const day = ensureDay(log.date);
      day.mood = log.mood ?? null;
      day.symptoms = Array.isArray(log.symptoms) ? log.symptoms.slice(0, 20) : [];
      day.energy = log.energy ?? null;
    }
  }

  return { summary, days };
}
