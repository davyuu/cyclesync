import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  getProfiles,
  type ProfileSnapshot,
} from '@/features/onboarding/profileService';

type ProfileContextValue = {
  profile: ProfileSnapshot | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
};

const ProfileContext = createContext<ProfileContextValue | undefined>(undefined);

export function ProfileProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadedForUid, setLoadedForUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setLoadedForUid(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const nextProfile = await getProfiles(user.uid);
      setProfile(nextProfile);
      setLoadedForUid(user.uid);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Unable to load your profile.',
      );
      setLoadedForUid(user.uid);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const value = useMemo(
    () => ({
      profile,
      loading: Boolean(user && (loading || loadedForUid !== user.uid)),
      error,
      refreshProfile,
    }),
    [profile, loading, loadedForUid, user, error, refreshProfile],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (!value) {
    throw new Error('useProfile must be used inside ProfileProvider.');
  }
  return value;
}
