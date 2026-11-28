import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth';
import { colors } from '../theme';

import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import EventsScreen from '../screens/EventsScreen';
import EventDetailScreen from '../screens/EventDetailScreen';
import CreateEventScreen from '../screens/CreateEventScreen';
import DashboardScreen from '../screens/DashboardScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function Tabs() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '700', fontSize: 12 },
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.border,
          height: 56 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Начало', tabBarLabel: 'Начало' }} />
      <Tab.Screen
        name="Events"
        component={EventsScreen}
        options={{ title: user?.role === 'elderly' ? 'Моите заявки' : 'Заявки', tabBarLabel: 'Заявки' }}
      />
      {user?.role === 'elderly' && (
        <Tab.Screen name="Create" component={CreateEventScreen} options={{ title: 'Нова', tabBarLabel: 'Нова' }} />
      )}
      <Tab.Screen name="Profile" component={DashboardScreen} options={{ title: 'Профил', tabBarLabel: 'Профил' }} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.blue} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerTintColor: colors.blue,
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="Main" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Вход' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Регистрация' }} />
        <Stack.Screen name="EventDetail" component={EventDetailScreen} options={{ title: 'Заявка' }} />
        <Stack.Screen name="CreateModal" component={CreateEventScreen} options={{ title: 'Нова заявка' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
