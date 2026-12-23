import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildShareProjection,
  createInviteToken,
  hashInviteToken,
  isSharePermissionLevel,
  getShareIdsForAccountDeletion,
  resolveSourceOwnerAndProfile,
} from './domain.js';

const baseInput = {
  shareId: 'share-1',
  ownerId: 'owner-1',
  profileId: 'owner-1',
  ownerDisplayName: 'Taylor',
  permissionLevel: 'CALENDAR' as const,
  cycleLengthPreference: 28,
  periodLengthPreference: 5,
  lastPeriodStartDate: '2026-03-01',
  periods: [
    { id: 'period-1', startDate: '2026-03-01', endDate: '2026-03-05' },
    { id: 'period-2', startDate: '2026-03-29', endDate: '2026-04-02' },
  ],
  dailyLogs: [
    {
      date: '2026-04-01',
      mood: 'calm',
      symptoms: ['cramps'],
      energy: 3,
      privateNotes: 'Never share this.',
      sexualActivity: 'Never share this.',
    },
  ],
  asOfDate: '2026-04-01',
};

describe('partner-sharing domain', () => {
  it('resolves cycle-profile trigger identity from its document path', () => {
    assert.deepEqual(
      resolveSourceOwnerAndProfile({ ownerId: 'owner-1' }, 'owner-1'),
      { ownerId: 'owner-1', profileId: 'owner-1' },
    );
    assert.deepEqual(
      resolveSourceOwnerAndProfile({ ownerId: 'owner-1', profileId: 'profile-1' }, 'fallback'),
      { ownerId: 'owner-1', profileId: 'profile-1' },
    );
    assert.equal(resolveSourceOwnerAndProfile({ profileId: 'profile-1' }, 'profile-1'), null);
    assert.equal(resolveSourceOwnerAndProfile({ ownerId: 'owner-1' }), null);
  });

  it('creates high-entropy URL-safe invite tokens and stores only a one-way hash', () => {
    const first = createInviteToken();
    const second = createInviteToken();
    assert.equal(first.length, 43);
    assert.notEqual(first, second);
    assert.equal(hashInviteToken(first).length, 64);
    assert.notEqual(hashInviteToken(first), first);
    assert.equal(hashInviteToken(first), hashInviteToken(first));
  });

  it('accepts only the three documented permission levels', () => {
    assert.equal(isSharePermissionLevel('BASIC'), true);
    assert.equal(isSharePermissionLevel('CALENDAR'), true);
    assert.equal(isSharePermissionLevel('DETAILED'), true);
    assert.equal(isSharePermissionLevel('ADMIN'), false);
    assert.equal(isSharePermissionLevel(null), false);
  });

  it('keeps BASIC projections coarse and free of calendar dates', () => {
    const { summary, days } = buildShareProjection({
      ...baseInput,
      permissionLevel: 'BASIC',
    });
    assert.equal(summary.phase, 'menstrual');
    assert.equal(summary.generalStatus, 'period');
    assert.equal('nextPeriodDate' in summary, false);
    assert.equal('fertileWindow' in summary, false);
    assert.deepEqual(days, {});
  });

  it('shares calendar events without daily log or private fields at CALENDAR level', () => {
    const { summary, days } = buildShareProjection(baseInput);
    assert.equal(summary.nextPeriodDate, '2026-04-26');
    assert.ok(Object.values(days).some((day) => day.actualPeriod));
    assert.ok(Object.values(days).some((day) => day.fertileWindow));
    assert.equal(
      Object.values(days).some((day) => 'mood' in day || 'symptoms' in day || 'energy' in day),
      false,
    );
    assert.equal(JSON.stringify({ summary, days }).includes('Never share this.'), false);
  });

  it('adds only explicitly shareable mood, symptoms and energy at DETAILED level', () => {
    const { summary, days } = buildShareProjection({
      ...baseInput,
      permissionLevel: 'DETAILED',
    });
    const day = days['2026-04-01'];
    assert.equal(summary.permissionLevel, 'DETAILED');
    assert.equal(day.mood, 'calm');
    assert.deepEqual(day.symptoms, ['cramps']);
    assert.equal(day.energy, 3);
    assert.equal('privateNotes' in day, false);
    assert.equal('sexualActivity' in day, false);
    assert.equal(JSON.stringify({ summary, days }).includes('Never share this.'), false);
  });
  it('plans deletion of only shares involving the deleted account', () => {
    const shares = [
      { id: 'owned', ownerId: 'owner', partnerId: 'partner-a' },
      { id: 'joined', ownerId: 'other-owner', partnerId: 'owner' },
      { id: 'unrelated', ownerId: 'other-owner', partnerId: 'other-partner' },
      { id: 'self', ownerId: 'owner', partnerId: 'owner' },
    ];
    assert.deepEqual(getShareIdsForAccountDeletion('owner', shares), ['owned', 'joined', 'self']);
    assert.throws(() => getShareIdsForAccountDeletion(' ', shares), /signed-in account/);
  });
});
