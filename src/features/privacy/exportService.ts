import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions } from '@/firebase/functions';

export type CycleSyncExport = {
  exportedAt: string;
  account: Record<string, unknown> | null;
  cycleProfile: Record<string, unknown> | null;
  periodIndex: Record<string, unknown> | null;
  periods: Record<string, unknown>[];
  dailyLogs: Record<string, unknown>[];
  privateDailyDetails: Record<string, unknown>[];
  privacySettings: Record<string, unknown> | null;
  ownedShares: Record<string, unknown>[];
  joinedShares: Record<string, unknown>[];
  pendingInvites: Record<string, unknown>[];
  sharedProfiles: Array<{
    shareId: string;
    summary: Record<string, unknown> | null;
    days: Record<string, unknown>[];
  }>;
};

export async function exportMyData(): Promise<CycleSyncExport> {
  const callable = httpsCallable<Record<string, never>, CycleSyncExport>(
    getFirebaseFunctions(),
    'exportMyData',
  );
  return (await callable({})).data;
}

export async function deleteMyAccount(): Promise<{ deleted: boolean }> {
  const callable = httpsCallable<Record<string, never>, { deleted: boolean }>(
    getFirebaseFunctions(),
    'deleteMyAccount',
  );
  return (await callable({})).data;
}
