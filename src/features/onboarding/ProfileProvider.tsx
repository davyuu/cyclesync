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
import { getProfiles, type ProfileSnapshot } from '@/features/onboarding/profileService';

type ProfileContextValue = {
  profile: ProfileSnapshot | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
};

const ProfileContext = createContext<ProfileContextValue | undefined>(undefined);

export function ProfileProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [profile, setProfile] = useState<ProfileSnapshot | null>(null);
  const [loadedForUid, setLoadedForUid] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;

    let active = true;
    getProfiles(uid)
      .then((nextProfile) => {
        if (!active) return;
        setProfile(nextProfile);
        setLoadedForUid(uid);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : 'Unable to load your profile.');
        setLoadedForUid(uid);
      });

    return () => {
      active = false;
    };
  }, [uid]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;

    setRefreshing(true);
    setError(null);
    try {
      const nextProfile = await getProfiles(user.uid);
      setProfile(nextProfile);
      setLoadedForUid(user.uid);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your profile.');
      setLoadedForUid(user.uid);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  const visibleProfile = user && loadedForUid === user.uid ? profile : null;
  const value = useMemo(
    () => ({
      profile: visibleProfile,
      loading: Boolean(user && (refreshing || loadedForUid !== user.uid)),
      error: user && loadedForUid === user.uid ? error : null,
      refreshProfile,
    }),
    [visibleProfile, refreshing, loadedForUid, user, error, refreshProfile],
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
