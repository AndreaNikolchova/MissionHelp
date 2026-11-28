import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { CITIES } from '../cities';
import { AlertBox, Button, Chip, Input, Screen, Subtitle, Title } from '../components/ui';
import { colors } from '../theme';

function normalizeBgPhone(raw) {
  let s = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (s.startsWith('00359')) s = `0${s.slice(5)}`;
  else if (s.startsWith('+359')) s = `0${s.slice(4)}`;
  else if (s.startsWith('359') && s.length >= 12) s = `0${s.slice(3)}`;
  return s;
}
function isValidBgPhone(raw) {
  return /^0(87|88|89|98)\d{7}$/.test(normalizeBgPhone(raw));
}
function isValidPersonName(value) {
  const s = String(value || '').trim();
  if (s.length < 2 || s.length > 50) return false;
  return /^[\p{L}][\p{L}\s'\-]*$/u.test(s);
}

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    city: 'София',
    cityOther: '',
    role: 'volunteer',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit() {
    setError('');
    if (!isValidPersonName(form.firstName) || !isValidPersonName(form.lastName)) {
      setError('Въведи валидни име и фамилия');
      return;
    }
    if (!isValidBgPhone(form.phone)) {
      setError('Невалиден мобилен номер (напр. 0888123456)');
      return;
    }
    if (!form.city) {
      setError('Избери град');
      return;
    }
    setLoading(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        city: form.city,
        cityOther: form.cityOther.trim(),
        role: form.role,
      });
      navigation.replace('Main', { screen: 'Profile' });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} scroll>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Title>Регистрация</Title>
        <Subtitle>Създай профил за няколко секунди.</Subtitle>
        {error ? <AlertBox type="error">{error}</AlertBox> : null}

        <Text style={styles.label}>Роля</Text>
        <View style={styles.row}>
          <Chip label="Доброволец" active={form.role === 'volunteer'} onPress={() => set('role', 'volunteer')} />
          <Chip label="Търся помощ" active={form.role === 'elderly'} onPress={() => set('role', 'elderly')} />
        </View>

        <Input label="Име *" value={form.firstName} onChangeText={(v) => set('firstName', v)} />
        <Input label="Фамилия *" value={form.lastName} onChangeText={(v) => set('lastName', v)} />
        <Input
          label="Имейл *"
          autoCapitalize="none"
          keyboardType="email-address"
          value={form.email}
          onChangeText={(v) => set('email', v)}
        />
        <Input label="Парола *" secureTextEntry value={form.password} onChangeText={(v) => set('password', v)} />
        <Input
          label="Мобилен телефон *"
          keyboardType="phone-pad"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          placeholder="0888 123 456"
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

        <Button title="Създай профил" variant="accent" onPress={onSubmit} loading={loading} />
        <Button
          title="Вече имаш профил? Влез"
          variant="ghost"
          style={{ marginTop: 10 }}
          onPress={() => navigation.navigate('Login')}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: '700', color: colors.blue, marginBottom: 8, fontSize: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
});
