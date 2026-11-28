import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '../auth';
import { AlertBox, Button, Input, Screen, Subtitle, Title } from '../components/ui';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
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
        <Title>Вход</Title>
        <Subtitle>Влез в профила си в Мисия: Подкрепа.</Subtitle>
        {error ? <AlertBox type="error">{error}</AlertBox> : null}
        <Input
          label="Имейл"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Input label="Парола" secureTextEntry value={password} onChangeText={setPassword} />
        <Button title="Влез" onPress={onSubmit} loading={loading} />
        <Button
          title="Нямаш профил? Регистрация"
          variant="ghost"
          style={{ marginTop: 10 }}
          onPress={() => navigation.navigate('Register')}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
