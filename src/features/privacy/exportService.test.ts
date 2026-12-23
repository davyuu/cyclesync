jest.mock('@/firebase/functions', () => ({
  getFirebaseFunctions: jest.fn(() => ({ name: 'test-functions' })),
}));

jest.mock('firebase/functions', () => ({
  httpsCallable: jest.fn(() => jest.fn().mockResolvedValue({ data: { deleted: true } })),
}));

import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions } from '@/firebase/functions';
import { deleteMyAccount, exportMyData } from './exportService';

describe('privacy callable service', () => {
  beforeEach(() => jest.clearAllMocks());

  it('calls the owner-scoped data export endpoint', async () => {
    await exportMyData();
    expect(httpsCallable).toHaveBeenCalledWith(
      { name: 'test-functions' },
      'exportMyData',
    );
    expect(getFirebaseFunctions).toHaveBeenCalled();
  });

  it('calls the authenticated account deletion endpoint', async () => {
    await expect(deleteMyAccount()).resolves.toEqual({ deleted: true });
    expect(httpsCallable).toHaveBeenCalledWith(
      { name: 'test-functions' },
      'deleteMyAccount',
    );
  });
});
