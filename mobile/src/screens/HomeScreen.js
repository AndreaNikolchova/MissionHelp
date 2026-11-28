import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { Button, Screen, useTabBottomPad } from '../components/ui';
import { colors, spacing } from '../theme';
import { CATEGORY_INFO } from '../constants';

const CATEGORY_BLURBS = {
  transport: 'До болница, аптека или на гости',
  shopping: 'Пазар, аптека, доставка до вратата',
  cleaning: 'Леко почистване у дома',
  donation: 'Храна, дрехи, вещи с грижа',
  home_event: 'Празник и компания в дома',
  companionship: 'Разговор, разходка, време заедно',
};

const CATEGORY_TONES = {
  transport: '#fff1ed',
  shopping: '#e8f5f3',
  cleaning: '#e8eef3',
  donation: '#fff1ed',
  home_event: '#e8f5f3',
  companionship: '#e8eef3',
};

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const bottomPad = useTabBottomPad();

  return (
    <Screen scroll contentStyle={{ paddingBottom: bottomPad, paddingTop: spacing.sm }}>
      <View style={styles.hero}>
        <Text style={styles.brand}>Мисия: Подкрепа</Text>
        <Text style={styles.heroTitle}>Помощ, когато е нужна най-много</Text>
        <Text style={styles.heroLead}>
          Свързваме доброволци с възрастни хора — превоз, покупки, почистване и компания.
        </Text>
        <Button
          title={user?.role === 'elderly' ? 'Моите заявки' : 'Виж заявките'}
          variant="accent"
          onPress={() => navigation.navigate('Events')}
        />
        <View style={{ height: 10 }} />
        {!user ? (
          <Button title="Регистрация" variant="light" onPress={() => navigation.navigate('Register')} />
        ) : user.role === 'elderly' ? (
          <Button title="Нова заявка" variant="light" onPress={() => navigation.navigate('Create')} />
        ) : (
          <Button title="Моят профил" variant="light" onPress={() => navigation.navigate('Profile')} />
        )}
      </View>

      <Text style={styles.section}>С какво помагаме</Text>
      <Text style={styles.sectionSub}>Избери категория и виж заявките.</Text>

      <View style={styles.grid}>
        {Object.entries(CATEGORY_INFO).map(([key, info]) => (
          <Pressable
            key={key}
            onPress={() => navigation.navigate('Events', { category: key })}
            style={[styles.catCard, { backgroundColor: CATEGORY_TONES[key] || colors.tint }]}
          >
            <Text style={styles.catIcon}>{info.icon}</Text>
            <Text style={styles.catLabel}>{info.label}</Text>
            <Text style={styles.catBlurb}>{CATEGORY_BLURBS[key]}</Text>
            <Text style={styles.catCta}>Виж заявки →</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.blue,
    borderRadius: 22,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  brand: { color: '#fff', fontWeight: '800', fontSize: 18, marginBottom: 10, opacity: 0.95 },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '800', marginBottom: 10, lineHeight: 32 },
  heroLead: { color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 22, marginBottom: 18 },
  section: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.blue,
    marginBottom: 4,
  },
  sectionSub: {
    color: colors.muted,
    marginBottom: spacing.md,
    fontSize: 14,
  },
  grid: {
    gap: 12,
  },
  catCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catIcon: { fontSize: 28, marginBottom: 8 },
  catLabel: { fontSize: 16, fontWeight: '800', color: colors.blue, marginBottom: 4 },
  catBlurb: { color: colors.muted, fontSize: 13, lineHeight: 18, marginBottom: 10 },
  catCta: { color: colors.accent, fontWeight: '700', fontSize: 13 },
});
