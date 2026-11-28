import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../api';
import { useAuth } from '../auth';
import { AlertBox, Button, Card, Muted, Screen, Title, useTabBottomPad } from '../components/ui';
import { colors, spacing } from '../theme';

async function pickImage(fromCamera) {
  const perm = fromCamera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Нужно е разрешение за камера/галерия');

  const result = fromCamera
    ? await ImagePicker.launchCameraAsync({
        quality: 0.7,
        base64: true,
        allowsEditing: true,
        aspect: [4, 3],
      })
    : await ImagePicker.launchImageLibraryAsync({
        quality: 0.7,
        base64: true,
        allowsEditing: true,
        aspect: [4, 3],
      });

  if (result.canceled || !result.assets?.[0]?.base64) return null;
  const asset = result.assets[0];
  return {
    uri: asset.uri,
    dataUrl: `data:image/jpeg;base64,${asset.base64}`,
  };
}

export default function VerifyScreen({ onDone }) {
  const { refresh, user } = useAuth();
  const bottomPad = useTabBottomPad();
  const [step, setStep] = useState(0);
  const [idCard, setIdCard] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  if (user?.verificationLevel === 'verified') {
    return (
      <Screen scroll contentStyle={{ paddingBottom: bottomPad }}>
        <AlertBox type="success">Вече си верифициран.</AlertBox>
        <Button title="Към профила" onPress={onDone} />
      </Screen>
    );
  }

  async function capture(which, fromCamera) {
    setError('');
    try {
      const img = await pickImage(fromCamera);
      if (!img) return;
      if (which === 'id') setIdCard(img);
      else setSelfie(img);
    } catch (e) {
      setError(e.message);
    }
  }

  async function submit() {
    setBusy(true);
    setError('');
    setStep(2);
    try {
      const d = await api.post('/verification', {
        idCardImage: idCard.dataUrl,
        selfieImage: selfie.dataUrl,
        ocr: {},
        faceMatch: { distance: 0.99, score: 0.01, matched: false },
      });
      await refresh();
      setResult(d);
      setStep(3);
    } catch (e) {
      setError(e.message);
      setStep(1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scroll contentStyle={{ paddingBottom: bottomPad, paddingTop: 8 }}>
      <Title>AI Верификация</Title>
      <Muted style={{ marginBottom: spacing.md }}>
        Снимай лична карта и селфи. На телефона заявката обикновено отива при администратор за преглед.
      </Muted>
      {error ? <AlertBox type="error">{error}</AlertBox> : null}

      {step === 0 && (
        <Card>
          <Text style={styles.h}>Стъпка 1 — Лична карта</Text>
          {idCard ? <Image source={{ uri: idCard.uri }} style={styles.preview} /> : <Muted>Няма снимка</Muted>}
          <View style={styles.row}>
            <Button title="Камера" style={{ flex: 1 }} onPress={() => capture('id', true)} />
            <Button title="Галерия" variant="ghost" style={{ flex: 1 }} onPress={() => capture('id', false)} />
          </View>
          <Button
            title="Продължи"
            variant="accent"
            disabled={!idCard}
            style={{ marginTop: 12 }}
            onPress={() => setStep(1)}
          />
          {onDone && <Button title="Отказ" variant="ghost" style={{ marginTop: 8 }} onPress={onDone} />}
        </Card>
      )}

      {step === 1 && (
        <Card>
          <Text style={styles.h}>Стъпка 2 — Селфи</Text>
          {selfie ? <Image source={{ uri: selfie.uri }} style={styles.preview} /> : <Muted>Няма снимка</Muted>}
          <View style={styles.row}>
            <Button title="Камера" style={{ flex: 1 }} onPress={() => capture('selfie', true)} />
            <Button title="Галерия" variant="ghost" style={{ flex: 1 }} onPress={() => capture('selfie', false)} />
          </View>
          <View style={styles.row}>
            <Button title="Назад" variant="ghost" style={{ flex: 1 }} onPress={() => setStep(0)} />
            <Button
              title="Изпрати"
              variant="accent"
              style={{ flex: 1 }}
              disabled={!selfie || busy}
              loading={busy}
              onPress={submit}
            />
          </View>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <Text style={styles.h}>Изпращане…</Text>
          <Muted>Моля изчакай.</Muted>
        </Card>
      )}

      {step === 3 && result && (
        <Card>
          {result.autoApproved ? (
            <>
              <Text style={styles.h}>Одобрен</Text>
              <AlertBox type="success">Профилът ти е верифициран.</AlertBox>
            </>
          ) : (
            <>
              <Text style={styles.h}>Изчаква администратор</Text>
              <AlertBox>Снимките са приети. Админ ще прегледа заявката.</AlertBox>
            </>
          )}
          <Button title="Към профила" variant="accent" onPress={onDone} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontWeight: '800', fontSize: 16, color: colors.blue, marginBottom: 10 },
  preview: { width: '100%', height: 200, borderRadius: 12, marginBottom: 12, backgroundColor: '#0f172a' },
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
});
