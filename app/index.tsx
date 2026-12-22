import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors } from '@/theme/tokens';

export default function IndexRoute() {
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

  return <Redirect href={user ? '/(tabs)' : '/(auth)/sign-in'} />;
}
