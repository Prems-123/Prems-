import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { CountdownText, Cover, StatusSticker } from '../../components/album';
import { CHANNEL_SPECS, ChannelInput } from '../../components/ChannelInput';
import { ResultCard } from '../../components/ResultCard';
import { Screen, useToast } from '../../components/Screen';
import { Avatar, Button, Card, Loading, Notice, Num, Row, SectionTitle, T } from '../../components/ui';
import { albumPredictions, albumScores, friendlyError, getAlbum, savePrediction } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { fmtDay, fmtDayTime, fmtInt, fromSqlDate } from '../../lib/format';
import { useLayout } from '../../lib/layout';
import { useLoad, useNow } from '../../lib/hooks';
import { sumSplit, type ChannelSplit } from '../../lib/scoring';
import { albumStatus, isOpen, lastMinute } from '../../lib/status';
import { font, useTheme } from '../../theme/tokens';

type Draft = Record<keyof ChannelSplit, number | null>;
const EMPTY: Draft = { physical: null, download: null, streaming: null };

export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const { c } = useTheme();
  const toast = useToast();
  const now = useNow(1000);
  const { columns } = useLayout();

  const { data, error, loading, reload } = useLoad(async () => {
    const [album, preds, scores] = await Promise.all([getAlbum(id), albumPredictions(id), albumScores(id)]);
    return { album, preds, scores };
  }, [id]);

  const mine = data?.preds.find((p) => p.user_id === uid);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(mine ? { physical: mine.physical, download: mine.download, streaming: mine.streaming } : EMPTY);
  }, [mine?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const complete = draft.physical != null && draft.download != null && draft.streaming != null;
  const draftTotal = (draft.physical ?? 0) + (draft.download ?? 0) + (draft.streaming ?? 0);
  const dirty = !mine || mine.physical !== draft.physical || mine.download !== draft.download || mine.streaming !== draft.streaming;

  const others = useMemo(() => {
    if (!data) return [];
    const scoreBy = new Map(data.scores.map((s) => [s.user_id, s]));
    return data.preds
      .map((p) => ({ ...p, total: sumSplit(p), score: scoreBy.get(p.user_id) }))
      .sort((a, b) => (b.score?.points ?? 0) - (a.score?.points ?? 0) || a.pseudo.localeCompare(b.pseudo));
  }, [data]);

  if (!data) {
    return <Screen back title="Album">{error ? <Notice kind="error">{error}</Notice> : <Loading />}</Screen>;
  }

  const { album } = data;
  const status = albumStatus(album, album.result, now);
  const open = isOpen(status);

  const save = async () => {
    if (!complete) return;
    setSaving(true);
    try {
      await savePrediction(uid, album.id, draft as ChannelSplit);
      toast(`Prono enregistré : ${fmtInt(draftTotal)}. Rendez-vous vendredi.`);
      reload();
    } catch (e) {
      toast(friendlyError(e), 'err');
      reload();
    } finally {
      setSaving(false);
    }
  };

  const avg = others.length ? Math.round(others.reduce((a, o) => a + o.total, 0) / others.length) : null;

  return (
    <Screen back onRefresh={reload} refreshing={loading}>
      <View style={{ flexDirection: columns === 2 ? 'row' : 'column', gap: columns === 2 ? 24 : 16, alignItems: columns === 2 ? 'flex-start' : 'stretch' }}>
      <View style={columns === 2 ? { width: 340 } : null}>
      {/* En-tête : la pochette d'abord */}
      <Card shadow={6} padding={0}>
        <View style={{ padding: 14, paddingBottom: 0 }}>
          <Cover color={album.cover_color} size="100%" label="POCHETTE PROVISOIRE · 1:1" />
          <View style={{ position: 'absolute', top: 4, left: 24 }}><StatusSticker status={status} /></View>
        </View>
        <View style={{ padding: 16, gap: 10 }}>
          <View>
            <T v="h1" style={{ fontSize: 22 }}>{album.title}</T>
            <T v="label" color={c.text2} style={{ marginTop: 4 }}>
              {album.artist}{album.genre ? ` · ${album.genre}` : ''}{album.release_date ? ` · ${fmtDay(fromSqlDate(album.release_date))}` : ''}
            </T>
          </View>
          {open && album.locks_at ? (
            <Row style={{ justifyContent: 'space-between', borderTopWidth: 2, borderColor: c.stroke, paddingTop: 10 }}>
              <T v="small">Ferme {fmtDayTime(lastMinute(album.locks_at))}</T>
              <CountdownText target={album.locks_at} />
            </Row>
          ) : null}
        </View>
      </Card>

      </View>
      <View style={[{ gap: 16, minWidth: 0 }, columns === 2 ? { flex: 1 } : null]}>
      {status === 'announced' && <Notice kind="info">Date de sortie pas encore confirmée. Les pronos ouvriront dès qu'elle sera fixée.</Notice>}
      {status === 'cancelled' && <Notice kind="warning">Sortie annulée : cet album ne rapporte pas de points.</Notice>}
      {status === 'unpublished' && <Notice kind="warning">Aucun chiffre public pour cet album : pas de points cette fois.</Notice>}

      {/* Saisie du prono */}
      {open && (
        <Card shadow={4} radius={28} padding={18}>
          <View style={{ gap: 18 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="h2" style={{ fontSize: 15 }}>Ton prono</T>
              <T v="small" style={{ fontFamily: font.bodyBold, fontSize: 11 }}>1re semaine · en unités</T>
            </Row>
            {CHANNEL_SPECS.map((spec) => (
              <ChannelInput key={spec.key} spec={spec} value={draft[spec.key]} onChange={(v) => setDraft((d) => ({ ...d, [spec.key]: v }))} />
            ))}
            <View style={{ backgroundColor: c.sun, borderWidth: 2, borderColor: '#1B1A2E', borderRadius: 18, padding: 16, gap: 4 }}>
              <T v="caption" color="#1B1A2E">Total · équivalents ventes</T>
              <Num size={44} color="#1B1A2E">{fmtInt(draftTotal)}</Num>
              <T v="small" color="#1B1A2E">physique + téléchargement + streaming (éq. ventes)</T>
            </View>
            <View style={{ gap: 6 }}>
              {album.previous_week1 != null && (
                <Row style={{ justifyContent: 'space-between' }}>
                  <T v="small" color={c.text2}>Son album précédent, 1re sem.</T>
                  <Num size={13}>{fmtInt(album.previous_week1)}</Num>
                </Row>
              )}
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="small" color={c.text2}>Pronos de ta ligue</T>
                <T v="small" style={{ fontFamily: font.bodyBold }}>cachés jusqu'au verrou</T>
              </Row>
            </View>
            {!complete && <T v="small">Remplis les 3 canaux (0 est accepté) pour valider.</T>}
            <Button label={mine ? (dirty ? 'Mettre à jour mon prono' : 'Prono enregistré') : 'Valider mon prono'} onPress={save} loading={saving} disabled={!complete || !dirty} />
            {mine && <T v="small" style={{ textAlign: 'center' }}>Modifiable jusqu'à {fmtDayTime(lastMinute(album.locks_at!))}.</T>}
          </View>
        </Card>
      )}

      {/* Après fermeture : mon prono figé + ceux de la ligue */}
      {(status === 'locked' || status === 'waiting') && (
        <>
          <Card>
            <View style={{ gap: 8 }}>
              <T v="caption">Ton prono · verrouillé</T>
              {mine ? (
                <>
                  <Num size={32}>{fmtInt(sumSplit(mine))}</Num>
                  <T v="small" color={c.text2}>
                    Physique {fmtInt(mine.physical)} · Téléchargement {fmtInt(mine.download)} · Streaming {fmtInt(mine.streaming)}
                  </T>
                  <T v="small">Ton prono est verrouillé. Rendez-vous vendredi pour savoir si t'as le flair.</T>
                </>
              ) : (
                <T>Tu n'as pas pronostiqué cet album à temps.</T>
              )}
            </View>
          </Card>
          {others.length > 1 && avg != null && (
            <SectionTitle right={<T v="small">moyenne {fmtInt(avg)}</T>}>Pronos de tes ligues</SectionTitle>
          )}
        </>
      )}

      {status === 'published' && (
        <ResultCard album={album} pred={mine} score={data.scores.find((s) => s.user_id === uid)} />
      )}
      {status === 'published' && others.length > 1 && <SectionTitle>Tes ligues sur cet album</SectionTitle>}

      {!open && others.length > 1 && (
        <View style={{ gap: 8 }}>
          {others.map((o) => (
            <Row key={o.user_id} gap={10} style={{ padding: 10, borderWidth: 2, borderColor: c.stroke, borderRadius: 14, backgroundColor: o.user_id === uid ? c.lavender : c.surface }}>
              <Avatar pseudo={o.pseudo} me={o.user_id === uid} size={32} />
              <View style={{ flex: 1 }}>
                <T v="label" color={o.user_id === uid ? '#1B1A2E' : c.text}>{o.pseudo}</T>
                <T v="small" style={{ fontSize: 11, color: o.user_id === uid ? '#3B3A52' : c.text3 }}>
                  {fmtInt(o.physical)} · {fmtInt(o.download)} · {fmtInt(o.streaming)}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Num size={15} color={o.user_id === uid ? '#1B1A2E' : c.text}>{fmtInt(o.total)}</Num>
                {o.score ? <T v="small" color={c.success} style={{ fontFamily: font.bodyHeavy }}>+{o.score.points} pts</T> : null}
              </View>
            </Row>
          ))}
        </View>
      )}
      </View>
      </View>
    </Screen>
  );
}
