import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { useAuth } from '../auth';
import { AlertBox, Badge, Button, Card, Muted, Screen, Title } from '../components/ui';
import { STATUS_INFO, categoryIcon, categoryLabel } from '../constants';
import { colors, spacing } from '../theme';

export default function EventDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const d = await api.get(`/events/${id}`);
      setEvent(d.event);
    } catch (e) {
      setEvent(null);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function apply() {
    setError('');
    setMsg('');
    try {
      const d = await api.post(`/events/${id}/apply`);
      setMsg(d.message);
      await load();
    } catch (e) {
      if (e.data?.needsVerification) {
        setError('Нужна е верификация. Пренасочваме към профила…');
        setTimeout(() => navigation.navigate('Main', { screen: 'Profile', params: { verify: true } }), 1000);
      } else {
        setError(e.message);
      }
    }
  }

  async function assign(volunteerId) {
    await api.post(`/events/${id}/assign`, { volunteerId });
    await load();
  }

  async function changeStatus(status) {
    await api.patch(`/events/${id}/status`, { status });
    await load();
  }

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <Muted>Зареждане…</Muted>
      </Screen>
    );
  }

  if (!event) {
    return (
      <Screen edges={['left', 'right', 'bottom']} scroll>
        <AlertBox type="error">{error || 'Заявката не е намерена.'}</AlertBox>
        {error?.includes('верифициран') && (
          <Button
            title="Към профила / верификация"
            variant="accent"
            onPress={() => navigation.navigate('Main', { screen: 'Profile', params: { verify: true } })}
          />
        )}
      </Screen>
    );
  }

  const status = STATUS_INFO[event.status];
  const uid = user ? String(user.id) : '';
  const isOwner = Boolean(uid && String(event.createdBy?._id) === uid);
  const hasApplied = Boolean(uid && event.applicants?.some((a) => String(a._id) === uid));
  const isAssigned = Boolean(uid && String(event.assignedVolunteer?._id) === uid);

  return (
    <Screen edges={['left', 'right', 'bottom']} scroll>
      <View style={styles.head}>
        <Text style={{ fontSize: 34 }}>{categoryIcon(event.category)}</Text>
        <Badge label={status?.label || event.status} color={status?.color} />
      </View>
      <Title>{event.title}</Title>
      <Muted style={{ marginBottom: spacing.md }}>{categoryLabel(event.category)}</Muted>

      {event.requiresVerified && <AlertBox>Тази заявка изисква верифициран профил.</AlertBox>}
      {error ? <AlertBox type="error">{error}</AlertBox> : null}
      {msg ? <AlertBox type="success">{msg}</AlertBox> : null}

      <Card>
        <Muted>Град</Muted>
        <Text style={styles.val}>{[event.district, event.city].filter(Boolean).join(', ') || '—'}</Text>
        {event.category === 'transport' && (
          <>
            <Muted style={{ marginTop: 10 }}>Маршрут</Muted>
            <Text style={styles.val}>
              {event.fromAddress || '?'} → {event.toAddress || '?'}
            </Text>
          </>
        )}
        {event.address ? (
          <>
            <Muted style={{ marginTop: 10 }}>Адрес</Muted>
            <Text style={styles.val}>{event.address}</Text>
          </>
        ) : null}
        {event.description ? (
          <>
            <Muted style={{ marginTop: 10 }}>Описание</Muted>
            <Text style={styles.val}>{event.description}</Text>
          </>
        ) : null}
        {event.items?.length > 0 && (
          <>
            <Muted style={{ marginTop: 10 }}>Списък</Muted>
            {event.items.map((item, i) => (
              <Text key={i} style={styles.val}>
                • {item}
              </Text>
            ))}
          </>
        )}
      </Card>

      {user?.role === 'volunteer' && !isOwner && event.status === 'open' &&
        (hasApplied ? (
          <AlertBox type="success">Вече си кандидатствал</AlertBox>
        ) : (
          <Button title="Кандидатствай като доброволец" onPress={apply} />
        ))}

      {!user && event.status === 'open' && (
        <Button title="Влез, за да кандидатстваш" onPress={() => navigation.navigate('Login')} />
      )}

      {isAssigned && event.status === 'assigned' && (
        <Button title="Започни задачата" variant="accent" onPress={() => changeStatus('in_progress')} />
      )}
      {isAssigned && event.status === 'in_progress' && (
        <Button title="Отбележи като завършена" variant="accent" onPress={() => changeStatus('completed')} />
      )}

      {isOwner && (
        <Card>
          <Text style={styles.blockTitle}>Кандидати ({event.applicants?.length || 0})</Text>
          {(event.applicants || []).length === 0 && <Muted>Все още няма кандидати.</Muted>}
          {(event.applicants || []).map((a) => (
            <View key={a._id} style={styles.applicant}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.val}>{a.name}</Text>
                {a.verificationLevel === 'verified' && (
                  <View style={{ marginTop: 6 }}>
                    <Badge label="верифициран" color={colors.green} />
                  </View>
                )}
              </View>
              {event.status === 'open' && (
                <Button
                  title="Избери"
                  onPress={() => assign(a._id)}
                  style={{ paddingVertical: 8, paddingHorizontal: 12 }}
                />
              )}
            </View>
          ))}
          {event.status !== 'cancelled' && event.status !== 'completed' && (
            <Button
              title="Откажи заявката"
              variant="danger"
              style={{ marginTop: 12 }}
              onPress={() => changeStatus('cancelled')}
            />
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  val: { color: colors.blue, fontWeight: '700', fontSize: 15, marginTop: 2 },
  blockTitle: { fontWeight: '800', fontSize: 16, color: colors.blue, marginBottom: 10 },
  applicant: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
