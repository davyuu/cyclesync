import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { getProfiles } from './profileService';
import { ProfileProvider, useProfile } from './ProfileProvider';

jest.mock('@/features/auth/AuthProvider', () => ({
  useAuth: jest.fn(),
}));

jest.mock('./profileService', () => ({
  getProfiles: jest.fn(),
}));

function ProfileLabel() {
  const { profile, loading, error, refreshProfile } = useProfile();
  return (
    <>
      <Text>
        {loading ? 'Loading profile' : profile?.cycleProfile ? 'Profile ready' : 'No profile'}
      </Text>
      {error ? <Text>{error}</Text> : null}
      <Pressable testID="refresh" onPress={() => void refreshProfile()}>
        <Text>Refresh</Text>
      </Pressable>
    </>
  );
}

describe('ProfileProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useAuth).mockReturnValue({
      user: { uid: 'owner' },
    } as never);
    jest.mocked(getProfiles).mockResolvedValue({
      accountProfile: {
        uid: 'owner',
        displayName: 'Taylor',
        email: 'owner@example.com',
        photoURL: null,
      },
      cycleProfile: {
        ownerId: 'owner',
        cycleLengthPreference: 28,
        periodLengthPreference: 5,
        lastPeriodStartDate: null,
        onboardingCompleted: true,
      },
    });
  });

  it('loads the signed-in user profile', async () => {
    const { getByText } = await render(
      <ProfileProvider>
        <ProfileLabel />
      </ProfileProvider>,
    );

    await waitFor(() => expect(getByText('Profile ready')).toBeTruthy());
    expect(getProfiles).toHaveBeenCalledWith('owner');
  });

  it('can refresh the profile on demand', async () => {
    const { getByTestId, getByText } = await render(
      <ProfileProvider>
        <ProfileLabel />
      </ProfileProvider>,
    );

    await waitFor(() => expect(getByText('Profile ready')).toBeTruthy());
    await fireEvent.press(getByTestId('refresh'));
    await waitFor(() => expect(getProfiles).toHaveBeenCalledTimes(2));
  });

  it('surfaces profile read errors', async () => {
    jest.mocked(getProfiles).mockRejectedValue(new Error('Firestore unavailable'));

    const { getByText } = await render(
      <ProfileProvider>
        <ProfileLabel />
      </ProfileProvider>,
    );

    await waitFor(() => expect(getByText('Firestore unavailable')).toBeTruthy());
  });

  it('clears profile data when the user signs out', async () => {
    const { getByText, getByTestId, rerender } = await render(
      <ProfileProvider>
        <ProfileLabel />
      </ProfileProvider>,
    );

    await waitFor(() => expect(getByText('Profile ready')).toBeTruthy());
    jest.mocked(useAuth).mockReturnValue({ user: null } as never);
    await rerender(
      <ProfileProvider>
        <ProfileLabel />
      </ProfileProvider>,
    );
    await waitFor(() => expect(getByText('No profile')).toBeTruthy());
    await fireEvent.press(getByTestId('refresh'));
    expect(getProfiles).toHaveBeenCalledTimes(1);
  });

  it('ignores profile results that arrive after the provider unmounts', async () => {
    let resolveProfile: (value: {
      accountProfile: null;
      cycleProfile: null;
    }) => void = () => undefined;
    const pending = new Promise<{ accountProfile: null; cycleProfile: null }>((resolve) => {
      resolveProfile = resolve;
    });
    jest.mocked(getProfiles).mockReturnValue(pending);

    const { unmount } = await render(
      <ProfileProvider>
        <ProfileLabel />
      </ProfileProvider>,
    );
    unmount();

    await act(async () => {
      resolveProfile({ accountProfile: null, cycleProfile: null });
      await pending;
    });
  });

  it('throws when the profile hook is used outside its provider', () => {
    expect(() => render(<ProfileLabel />)).toThrow(
      'useProfile must be used inside ProfileProvider.',
    );
  });
});
