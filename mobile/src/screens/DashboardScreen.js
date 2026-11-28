import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { useAuth } from '../auth';
import { AlertBox, Badge, Button, Card, Muted, Screen, Title, useTabBottomPad } from '../components/ui';
import { STATUS_INFO, categoryIcon } from '../constants';
import { colors, spacing } from '../theme';
import VerifyScreen from './VerifyScreen';

export default function DashboardScreen({ navigation, route }) {
  const { user, logout, refresh } = useAuth();
  const bottomPad = useTabBottomPad();
  const [created, setCreated] = useState([]);
  const [assigned, setAssigned] = useState([]);
  const [showVerify, setShowVerify] = useState(false);
  const isHelpSeeker = user?.role === 'elderly';
  const isVolunteer = user?.role === 'volunteer';

  useEffect(() => {
    if (route.params?.verify && isVolunteer && user?.verificationLevel !== 'verified') {
      setShowVerify(true);
    }
  }, [route.params?.verify, isVolunteer, user?.verificationLevel]);

  const userId = user?.id;
  const userRole = user?.role;

  useFocusEffect(
    useCallback(() => {
      if (!userId || userRole === 'admin') return undefined;
      let cancelled = false;

      (async () => {
        try {
          await refresh();
        } catch {
          /* ignore */
        }
        if (cancelled) return;

        try {
          if (userRole === 'elderly') {
            const d = await api.get('/events/mine/created');
            if (!cancelled) setCreated(d.events || []);
          } else if (userRole === 'volunteer') {
            const d = await api.get('/events/mine/assigned');
            if (!cancelled) setAssigned(d.events || []);
          }
        } catch {
          /* ignore */
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [userId, userRole, refresh])
  );

  if (!user) {
    return (
      <Screen scroll contentStyle={{ paddingBottom: bottomPad, paddingTop: 8 }}>
        <Title>Моят профил</Title>
        <AlertBox>Влез или се регистрирай, за да видиш профила.</AlertBox>
        <Button title="Вход" onPress={() => navigation.navigate('Login')} />
        <View style={{ height: 10 }} />
        <Button title="Регистрация" variant="accent" onPress={() => navigation.navigate('Register')} />
      </Screen>
    );
  }

  if (user.role === 'admin') {
    return (
      <Screen scroll contentStyle={{ paddingBottom: bottomPad, paddingTop: 8 }}>
        <Title>Админ</Title>
        <Muted>Админ панелът е в уеб версията: localhost:5173/admin</Muted>
        <Button title="Изход" variant="accent" style={{ marginTop: 16 }} onPress={logout} />
      </Screen>
    );
  }

  if (isVolunteer && showVerify && user.verificationLevel !== 'verified') {
    return <VerifyScreen onDone={() => setShowVerify(false)} />;
  }

  return (
    <Screen scroll contentStyle={{ paddingBottom: bottomPad, paddingTop: 8 }}>
      <Title>Здравей, {user.name}!</Title>
      <Muted style={{ marginBottom: spacing.md }}>
        {isHelpSeeker ? 'Търсиш помощ' : 'Доброволец'} · {user.city || 'без град'}
      </Muted>

      {isVolunteer && (
        <Card>
          <Text style={styles.h3}>Статус на профила</Text>
          {user.verificationLevel === 'verified' ? (
            <>
              <Badge label="Верифициран доброволец" color={colors.green} />
              <Muted style={{ marginTop: 8 }}>Можеш да кандидатстваш и за чувствителни задачи.</Muted>
            </>
          ) : user.verificationStatus === 'pending' ? (
            <>
              <Badge label="Чака преглед" color={colors.amber} />
              <Muted style={{ marginTop: 8 }}>Администратор ще прегледа заявката.</Muted>
            </>
          ) : (
            <>
              <Badge label="Базов профил" color={colors.muted} />
              <Muted style={{ marginTop: 8 }}>Верифицирай се с лична карта + селфи.</Muted>
              <Button
                title="Верифицирай се"
                variant="accent"
                style={{ marginTop: 12 }}
                onPress={() => setShowVerify(true)}
              />
            </>
          )}
        </Card>
      )}

      <Card>
        <Text style={styles.h3}>Данни</Text>
        <Muted>Имейл</Muted>
        <Text style={styles.val}>{user.email}</Text>
        <Muted style={{ marginTop: 8 }}>Телефон</Muted>
        <Text style={styles.val}>{user.phone || '—'}</Text>
      </Card>

      {isHelpSeeker && (
        <Card>
          <View style={styles.row}>
            <Text style={styles.h3}>Моите заявки</Text>
            <Button
              title="+ Нова"
              onPress={() => navigation.navigate('Create')}
              style={{ paddingVertical: 8, paddingHorizontal: 12 }}
            />
          </View>
          {created.length === 0 ? (
            <Muted>Нямаш създадени заявки.</Muted>
          ) : (
            created.map((ev) => (
              <EventLine key={ev._id} ev={ev} onPress={() => navigation.navigate('EventDetail', { id: ev._id })} />
            ))
          )}
        </Card>
      )}

      {isVolunteer && (
        <Card>
          <Text style={styles.h3}>Моите задачи</Text>
          {assigned.length === 0 ? (
            <Muted>Нямаш назначени задачи.</Muted>
          ) : (
            assigned.map((ev) => (
              <EventLine key={ev._id} ev={ev} onPress={() => navigation.navigate('EventDetail', { id: ev._id })} />
            ))
          )}
          <Button title="Разгледай заявки" style={{ marginTop: 12 }} onPress={() => navigation.navigate('Events')} />
        </Card>
      )}

      <Button title="Изход" variant="accent" onPress={logout} />
    </Screen>
  );
}

function EventLine({ ev, onPress }) {
  const status = STATUS_INFO[ev.status];
  return (
    <Pressable onPress={onPress} style={styles.eventLine}>
      <Text style={styles.eventLineText} numberOfLines={2}>
        {categoryIcon(ev.category)} {ev.title}
      </Text>
      <Muted>{status?.label || ev.status}</Muted>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  h3: { fontWeight: '800', fontSize: 16, color: colors.blue, marginBottom: 8 },
  val: { fontWeight: '700', color: colors.blue, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  eventLine: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  eventLineText: { fontWeight: '700', color: colors.blue, marginBottom: 4 },
});
