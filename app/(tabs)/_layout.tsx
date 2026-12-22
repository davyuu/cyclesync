import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { colors, spacing } from '@/theme/tokens';
import { useAuth } from '@/features/auth/AuthProvider';

export const TAB_ITEMS = [
  { name: 'index', title: 'Home', symbol: '⌂' },
  { name: 'calendar', title: 'Calendar', symbol: '▦' },
  { name: 'tracking', title: 'Log', symbol: '＋' },
  { name: 'partner', title: 'Partner', symbol: '♡' },
  { name: 'settings', title: 'Settings', symbol: '⚙' },
] as const;

export default function TabLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.canvas,
        }}
      >
        <ActivityIndicator color={colors.plum} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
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
