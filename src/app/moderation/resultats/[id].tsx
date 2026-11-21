// Saisie manuelle des chiffres SNEP et calcul des points (modérateur).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Screen, useToast } from '../../../components/Screen';
import { Button, Card, Field, Loading, Notice, Num, Row, T } from '../../../components/ui';
import { clearResult, friendlyError, getAlbum, publishResult, type AlbumWithResult, type ResultInput } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { fmtInt, isoWeek, parseCount } from '../../../lib/format';
import { useTheme } from '../../../theme/tokens';

type Mode = ResultInput['mode'];
const MODES: { key: Mode; label: string; help: string }[] = [
  { key: 'detail', label: 'Détail 3 canaux', help: 'Points calculés canal par canal.' },
  { key: 'total', label: 'Total seul', help: 'Chaque joueur est noté sur la somme de ses 3 canaux.' },
  { key: 'unpublished', label: 'Non publié', help: 'Aucun chiffre public : pas de points.' },
];

export default function Resultats() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const { c } = useTheme();
  const toast = useToast();
  const [album, setAlbum] = useState<AlbumWithResult | null>(null);
  const [mode, setMode] = useState<Mode>('detail');
  const [physical, setPhysical] = useState('');
  const [download, setDownload] = useState('');
  const [streaming, setStreaming] = useState('');
  const [total, setTotal] = useState('');
  const [week, setWeek] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getAlbum(id).then((a) => {
      setAlbum(a);
      const r = a.result;
      if (r) {
        setMode(r.mode);
        setPhysical(r.physical != null ? String(r.physical) : '');
        setDownload(r.download != null ? String(r.download) : '');
        setStreaming(r.streaming != null ? String(r.streaming) : '');
        setTotal(r.total != null ? String(r.total) : '');
        setWeek(r.chart_week ?? '');
      } else if (a.locks_at) {
        // Semaine de classement = semaine de sortie.
        setWeek(`S${isoWeek(new Date(a.locks_at))}`);
      }
    }).catch((e) => setErr(friendlyError(e)));
  }, [id]);

  if (!profile?.is_moderator) return <Screen back title="Chiffres"><Notice kind="error">Réservé aux modérateurs.</Notice></Screen>;
  if (!album) return <Screen back title="Chiffres">{err ? <Notice kind="error">{err}</Notice> : <Loading />}</Screen>;

  const p = parseCount(physical), d = parseCount(download), s = parseCount(streaming), t = parseCount(total);
  const input: ResultInput | null =
    mode === 'detail' ? (p != null && d != null && s != null ? { mode, physical: p, download: d, streaming: s } : null)
    : mode === 'total' ? (t != null ? { mode, total: t } : null)
    : { mode: 'unpublished' };
  const computedTotal = mode === 'detail' && p != null && d != null && s != null ? p + d + s : t;

  const publish = () => {
    if (!input) return;
    const summary = input.mode === 'unpublished' ? 'Album marqué « non publié », aucun point.' : `Total ${fmtInt(computedTotal ?? 0)}. Les points de tous les pronos seront (re)calculés.`;
    Alert.alert('Publier ces chiffres ?', summary, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Publier', onPress: async () => {
          setBusy(true);
          setErr(null);
          try {
            const n = await publishResult(album.id, input, week.trim() || null);
            toast(input.mode === 'unpublished' ? 'Album marqué non publié.' : `Chiffres publiés. ${n} prono${n > 1 ? 's' : ''} noté${n > 1 ? 's' : ''}.`);
            router.back();
          } catch (e) {
            setErr(friendlyError(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const clear = () => Alert.alert('Retirer les chiffres ?', 'Les points de cet album seront supprimés et l\'album repassera « en attente ».', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: async () => { try { await clearResult(album.id); router.back(); } catch (e) { toast(friendlyError(e), 'err'); } } },
  ]);

  return (
    <Screen back kicker={`${album.artist} · ${album.title}`} title="Chiffres SNEP">
      <Notice>Saisis les chiffres de la 1re semaine, à l'unité. Le streaming est en équivalents ventes (pas en nombre de streams).</Notice>
      <Card shadow={4} padding={16}>
        <View style={{ gap: 14 }}>
          <T v="label">Qu'est-ce qui a été publié ?</T>
          <View style={{ gap: 8 }}>
            {MODES.map((m) => (
              <Pressable key={m.key} onPress={() => setMode(m.key)} accessibilityRole="radio" accessibilityState={{ selected: mode === m.key }}
                style={{ borderWidth: 2, borderColor: mode === m.key ? c.primary : c.stroke, backgroundColor: mode === m.key ? c.lavender : c.surface, borderRadius: 14, padding: 12 }}>
                <T v="label" color={mode === m.key ? '#1B1A2E' : undefined}>{m.label}</T>
                <T v="small" color={mode === m.key ? '#3B3A52' : undefined}>{m.help}</T>
              </Pressable>
            ))}
          </View>

          {mode === 'detail' && (
            <>
              <Field label="Physique" value={physical} onChangeText={setPhysical} keyboardType="number-pad" />
              <Field label="Téléchargement" value={download} onChangeText={setDownload} keyboardType="number-pad" />
              <Field label="Streaming · équivalents ventes" value={streaming} onChangeText={setStreaming} keyboardType="number-pad" />
            </>
          )}
          {mode === 'total' && (
            <Field label="Total · équivalents ventes" value={total} onChangeText={setTotal} keyboardType="number-pad" />
          )}
          {mode !== 'unpublished' && (
            <>
              <Field label="Semaine du classement" value={week} onChangeText={setWeek} placeholder="S48" />
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="label">Total</T>
                <Num size={24}>{computedTotal != null ? fmtInt(computedTotal) : '—'}</Num>
              </Row>
            </>
          )}
          {err ? <Notice kind="error">{err}</Notice> : null}
          <Button label="Publier et calculer les points" onPress={publish} loading={busy} disabled={!input} />
        </View>
      </Card>
      {album.result && <Button kind="tertiary" label="Retirer les chiffres publiés" onPress={clear} />}
    </Screen>
  );
}
