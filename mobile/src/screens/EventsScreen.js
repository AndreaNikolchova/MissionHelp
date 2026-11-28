import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useAuth } from '../auth';
import { API_URL, api } from '../api';
import { AlertBox, Badge, Button, Card, Muted, Screen, Title, useTabBottomPad } from '../components/ui';
import { CATEGORY_INFO, STATUS_INFO, categoryIcon, categoryLabel } from '../constants';
import { colors, spacing } from '../theme';

export default function EventsScreen({ navigation, route }) {
  const { user } = useAuth();
  const bottomPad = useTabBottomPad();
  const isHelpSeeker = user?.role === 'elderly';
  const isVerified = user?.role === 'admin' || user?.verificationLevel === 'verified';
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [category, setCategory] = useState(route.params?.category || '');
  const [coords, setCoords] = useState(null);

  useEffect(() => {
    if (route.params?.category != null) {
      setCategory(route.params.category);
    }
  }, [route.params?.category]);

  useEffect(() => {
    (async () => {
      if (isHelpSeeker) return;
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({});
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        }
      } catch {
        /* ignore */
      }
    })();
  }, [isHelpSeeker]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (!isHelpSeeker) params.set('status', 'open');
      if (category) params.set('category', category);
      if (!isHelpSeeker && nearbyOnly && coords) {
        params.set('lat', String(coords.lat));
        params.set('lng', String(coords.lng));
        params.set('radiusKm', '20');
        params.set('nearbyOnly', 'true');
      } else {
        params.set('nearbyOnly', 'false');
      }
      const d = await api.get(`/events?${params.toString()}`);
      let list = d.events || [];
      if (!isHelpSeeker && !isVerified) {
        list = list.filter((ev) => !ev.requiresVerified && !CATEGORY_INFO[ev.category]?.sensitive);
      }
      setEvents(list);
    } catch (e) {
      setEvents([]);
      setError(e.message || `Няма връзка със сървъра (${API_URL})`);
    } finally {
      setLoading(false);
    }
  }, [category, coords, isHelpSeeker, isVerified, nearbyOnly]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const cats = Object.entries(CATEGORY_INFO).filter(([, info]) => isHelpSeeker || isVerified || !info.sensitive);
  const filters = [{ key: '', label: 'Всички' }, ...cats.map(([key, info]) => ({ key, label: `${info.icon} ${info.label}` }))];

  return (
    <Screen style={{ paddingHorizontal: 0 }} edges={['top', 'left', 'right']}>
      <FlatList
        style={{ flex: 1 }}
        data={events}
        keyExtractor={(item) => item._id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: bottomPad, flexGrow: 1 }}
        ListHeaderComponent={
          <View>
            <View style={styles.head}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Title>{isHelpSeeker ? 'Моите заявки' : 'Заявки'}</Title>
                <Muted>
                  {isHelpSeeker
                    ? 'Само твоите заявки и кандидатите'
                    : nearbyOnly && coords
                      ? 'В радиус 20 км от теб'
                      : 'Всички отворени заявки'}
                </Muted>
                <Muted style={{ marginTop: 4, fontSize: 11 }}>API: {API_URL}</Muted>
              </View>
              {isHelpSeeker ? (
                <Button
                  title="+ Нова"
                  variant="accent"
                  onPress={() => navigation.navigate('Create')}
                  style={{ paddingHorizontal: 12 }}
                />
              ) : null}
            </View>

            {error ? <AlertBox type="error">{error}</AlertBox> : null}

            {!isHelpSeeker && (
              <View style={styles.filters}>
                <Pressable
                  onPress={() => setNearbyOnly(false)}
                  style={[styles.pill, !nearbyOnly && styles.pillActive]}
                >
                  <Text style={[styles.pillText, !nearbyOnly && styles.pillTextActive]}>Всички</Text>
                </Pressable>
                <Pressable
                  onPress={() => setNearbyOnly(true)}
                  style={[styles.pill, nearbyOnly && styles.pillActive]}
                >
                  <Text style={[styles.pillText, nearbyOnly && styles.pillTextActive]}>Наблизо</Text>
                </Pressable>
                {filters
                  .filter((f) => f.key)
                  .map((item) => (
                    <Pressable
                      key={item.key}
                      onPress={() => setCategory(category === item.key ? '' : item.key)}
                      style={[styles.pill, category === item.key && styles.pillActive]}
                    >
                      <Text style={[styles.pillText, category === item.key && styles.pillTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <Muted style={{ marginTop: 20 }}>
              {error ? 'Неуспешно зареждане.' : 'Няма заявки в сървъра в момента.'}
            </Muted>
          ) : null
        }
        renderItem={({ item }) => {
          const status = STATUS_INFO[item.status];
          return (
            <Pressable onPress={() => navigation.navigate('EventDetail', { id: item._id })}>
              <Card>
                <View style={styles.row}>
                  <Text style={{ fontSize: 28 }}>{categoryIcon(item.category)}</Text>
                  <Badge label={status?.label || item.status} color={status?.color} />
                </View>
                <Text style={styles.evTitle}>{item.title}</Text>
                <Muted>
                  {categoryLabel(item.category)} · {[item.district, item.city].filter(Boolean).join(', ') || 'без град'}
                  {item.distanceKm != null ? ` · ${item.distanceKm} км` : ''}
                </Muted>
                {isHelpSeeker && (
                  <Muted style={{ marginTop: 8 }}>
                    {(item.applicants?.length || 0) === 0
                      ? 'Все още няма кандидати'
                      : `${item.applicants.length} доброволци искат да помогнат`}
                  </Muted>
                )}
              </Card>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  evTitle: { fontSize: 17, fontWeight: '800', color: colors.blue, marginBottom: 4 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  pillText: { color: colors.blue, fontWeight: '700', fontSize: 13 },
  pillTextActive: { color: '#fff' },
});
