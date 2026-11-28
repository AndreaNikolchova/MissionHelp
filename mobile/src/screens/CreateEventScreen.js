import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../auth';
import { CITIES } from '../cities';
import { CATEGORY_INFO } from '../constants';
import { AlertBox, Button, Chip, Input, Screen, Subtitle, Title, useTabBottomPad } from '../components/ui';
import { colors } from '../theme';

export default function CreateEventScreen({ navigation }) {
  const { user } = useAuth();
  const bottomPad = useTabBottomPad(24);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'shopping',
    city: user?.city || 'София',
    cityOther: '',
    district: '',
    address: '',
    fromAddress: '',
    toAddress: '',
    items: [''],
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user?.role === 'volunteer') {
    return (
      <Screen>
        <AlertBox type="error">Доброволците не създават заявки.</AlertBox>
        <Button title="Към заявките" onPress={() => navigation.navigate('Events')} />
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen>
        <AlertBox>Влез като човек, който търси помощ, за да създадеш заявка.</AlertBox>
        <Button title="Вход" onPress={() => navigation.navigate('Login')} />
      </Screen>
    );
  }

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit() {
    setError('');
    setLoading(true);
    try {
      const city = form.city === 'Друг' ? form.cityOther.trim() : form.city;
      const d = await api.post('/events', {
        title: form.title,
        description: form.description,
        category: form.category,
        city,
        district: form.district,
        address: form.address,
        fromAddress: form.fromAddress,
        toAddress: form.toAddress,
        items: form.items,
      });
      navigation.navigate('EventDetail', { id: d.event._id });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const showItems = form.category === 'shopping' || form.category === 'donation';
  const showTransport = form.category === 'transport';

  return (
    <Screen scroll contentStyle={{ paddingBottom: bottomPad, paddingTop: 8 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Title>Нова заявка</Title>
        <Subtitle>Попълни град и детайли ръчно. GPS се ползва само при търсене.</Subtitle>
        {error ? <AlertBox type="error">{error}</AlertBox> : null}

        <Text style={styles.label}>Категория</Text>
        <View style={styles.wrap}>
          {Object.entries(CATEGORY_INFO).map(([key, info]) => (
            <Chip
              key={key}
              label={`${info.icon} ${info.label}`}
              active={form.category === key}
              onPress={() => set('category', key)}
            />
          ))}
        </View>

        <Input label="Заглавие *" value={form.title} onChangeText={(v) => set('title', v)} />
        <Input
          label="Описание"
          value={form.description}
          onChangeText={(v) => set('description', v)}
          multiline
          style={{ minHeight: 80, textAlignVertical: 'top' }}
        />

        <Text style={styles.label}>Град *</Text>
        <View style={styles.wrap}>
          {CITIES.map((c) => (
            <Chip key={c} label={c} active={form.city === c} onPress={() => set('city', c)} />
          ))}
        </View>
        {form.city === 'Друг' && (
          <Input label="Име на града *" value={form.cityOther} onChangeText={(v) => set('cityOther', v)} />
        )}
        <Input label="Район" value={form.district} onChangeText={(v) => set('district', v)} />

        {showTransport ? (
          <>
            <Input label="Начална точка *" value={form.fromAddress} onChangeText={(v) => set('fromAddress', v)} />
            <Input label="Крайна точка *" value={form.toAddress} onChangeText={(v) => set('toAddress', v)} />
          </>
        ) : (
          <Input label="Адрес" value={form.address} onChangeText={(v) => set('address', v)} />
        )}

        {showItems && (
          <>
            <Text style={styles.label}>{form.category === 'shopping' ? 'Списък за покупки' : 'Какво се дарява'}</Text>
            {form.items.map((item, i) => (
              <Input
                key={i}
                value={item}
                onChangeText={(v) => {
                  const items = [...form.items];
                  items[i] = v;
                  set('items', items);
                }}
                placeholder={`Артикул ${i + 1}`}
              />
            ))}
            <Button title="+ Добави ред" variant="ghost" onPress={() => set('items', [...form.items, ''])} />
          </>
        )}

        <Button
          title="Публикувай заявката"
          variant="accent"
          onPress={onSubmit}
          loading={loading}
          style={{ marginTop: 12 }}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: '700', color: colors.blue, marginBottom: 8, fontSize: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
});
