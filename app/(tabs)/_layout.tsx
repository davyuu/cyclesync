import { Redirect, Tabs, useSegments } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { colors, spacing } from '@/theme/tokens';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/onboarding/ProfileProvider';

export const TAB_ITEMS = [
  { name: 'index', title: 'Home', symbol: '⌂' },
  { name: 'calendar', title: 'Calendar', symbol: '▦' },
  { name: 'tracking', title: 'Log', symbol: '＋' },
  { name: 'partner', title: 'Partner', symbol: '♡' },
  { name: 'settings', title: 'Settings', symbol: '⚙' },
] as const;

export default function TabLayout() {
  const { user, loading: authLoading } = useAuth();
  const segments = useSegments();
  const { profile, loading: profileLoading, error, refreshProfile } = useProfile();

  if (authLoading || (user && profileLoading)) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.canvas,
        }}
      >
        <ActivityIndicator
          accessibilityLabel="Loading your CycleSync profile"
          color={colors.plum}
        />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.canvas,
          padding: spacing.lg,
          justifyContent: 'center',
          gap: spacing.md,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ color: colors.ink, fontSize: 22, fontWeight: '700' }}
        >
          We could not load your profile.
        </Text>
        <Text
          accessibilityRole="alert"
          style={{ color: '#8F3047', fontSize: 14, lineHeight: 21 }}
        >
          {error}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry loading profile"
          onPress={() => void refreshProfile()}
          style={{
            minHeight: 48,
            backgroundColor: colors.plum,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: spacing.md,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const isPartnerRoute = segments.includes('partner');
  if (!profile?.cycleProfile?.onboardingCompleted && !isPartnerRoute) {
    return <Redirect href="/(onboarding)" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.plum,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 68,
          paddingTop: spacing.xs,
          paddingBottom: spacing.sm,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      {TAB_ITEMS.map((item) => (
        <Tabs.Screen
          key={item.name}
          name={item.name}
          options={{
            title: item.title,
            tabBarAccessibilityLabel: `${item.title} tab`,
            tabBarIcon: ({ color }) => (
              <Text accessibilityElementsHidden style={{ color, fontSize: 21 }}>
                {item.symbol}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
