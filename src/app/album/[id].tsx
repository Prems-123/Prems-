import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { CountdownText, Cover, StatusTag } from '../../components/album';
import { CHANNEL_SPECS, ChannelInput } from '../../components/ChannelInput';
import { ResultCard } from '../../components/ResultCard';
import { Screen, useToast } from '../../components/Screen';
import { Avatar, Button, Card, Divider, Loading, Notice, Num, Row, SectionTitle, T, TextLink } from '../../components/ui';
import { albumPredictions, albumScores, friendlyError, getAlbum, savePrediction } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { fmtDay, fmtDayTime, fmtInt, fromSqlDate } from '../../lib/format';
import { useLayout } from '../../lib/layout';
import { useLoad, useNow } from '../../lib/hooks';
import { sumSplit, type ChannelSplit } from '../../lib/scoring';
import { albumStatus, isOpen, lastMinute } from '../../lib/status';
import { useTheme } from '../../theme/tokens';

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
    <Screen back navTitle={album.title} onRefresh={reload} refreshing={loading}>
      <View style={{ flexDirection: columns === 2 ? 'row' : 'column', gap: columns === 2 ? 24 : 16, alignItems: columns === 2 ? 'flex-start' : 'stretch' }}>
      <View style={[{ alignItems: 'center', gap: 16 }, columns === 2 ? { width: 340 } : null]}>
        <View style={{ width: '100%', maxWidth: columns === 2 ? 340 : 280 }}>
          <Cover color={album.cover_color} url={album.cover_url} size="100%" shadow />
        </View>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <T v="h1" style={{ textAlign: 'center', fontSize: 24, lineHeight: 30, letterSpacing: -0.4 }}>{album.title}</T>
          <T v="body" color={c.text2} style={{ fontSize: 18, lineHeight: 24, textAlign: 'center' }}>{album.artist}</T>
          <T v="small" style={{ textAlign: 'center', marginTop: 2 }}>
            {[album.genre, album.release_date ? fmtDay(fromSqlDate(album.release_date)) : null].filter(Boolean).join(' · ')}
          </T>
        </View>
        {open && album.locks_at ? (
          <Row gap={8} style={{ backgroundColor: c.surface, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.live }} />
            <T v="small" color={c.text3}>Ferme dans</T>
            <CountdownText target={album.locks_at} size={13} seconds={false} />
          </Row>
        ) : (
          <StatusTag status={status} />
        )}
      </View>
      <View style={[{ gap: 16, minWidth: 0 }, columns === 2 ? { flex: 1 } : null]}>
      {status === 'announced' && <Notice kind="info">Date de sortie pas encore confirmée. Les pronos ouvriront dès qu'elle sera fixée.</Notice>}
      {status === 'cancelled' && <Notice kind="warning">Sortie annulée : cet album ne rapporte pas de points.</Notice>}
      {status === 'unpublished' && <Notice kind="warning">Aucun chiffre public pour cet album : pas de points cette fois.</Notice>}

      {/* Saisie du prono */}
      {open && (
        <>
          <SectionTitle right={<TextLink label="Comment le SNEP compte ?" onPress={() => router.navigate('/faq?q=ventes')} />}>Ton prono</SectionTitle>
          <Card padding={16}>
            <View style={{ gap: 16 }}>
              {CHANNEL_SPECS.map((spec, i) => (
                <View key={spec.key} style={{ gap: 16 }}>
                  {i > 0 ? <Divider /> : null}
                  <ChannelInput spec={spec} value={draft[spec.key]} onChange={(v) => setDraft((d) => ({ ...d, [spec.key]: v }))}
                    reference={{ physical: album.previous_physical, download: album.previous_download, streaming: album.previous_streaming }[spec.key]} />
                </View>
              ))}
            </View>
          </Card>
          <Card padding={16}>
            <T v="small" color={c.text3}>Total · équivalents ventes</T>
            <Num size={40}>{fmtInt(draftTotal)}</Num>
            <View style={{ gap: 4, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: c.line }}>
              {album.previous_week1 != null && (
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <T v="small" style={{ flex: 1 }}>
                    Album précédent{album.previous_title ? ` (${album.previous_title})` : ''}, 1re semaine
                  </T>
                  <Num size={13} color={c.accent}>{fmtInt(album.previous_week1)}</Num>
                </Row>
              )}
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="small">Pronos de ta ligue</T>
                <T v="small" color={c.text}>cachés jusqu'au verrou</T>
              </Row>
            </View>
          </Card>
          {!complete && <T v="small">Remplis les 3 canaux (0 est accepté) pour valider.</T>}
          <Button label={mine ? (dirty ? 'Mettre à jour mon prono' : 'Prono enregistré') : 'Valider mon prono'} onPress={save} loading={saving} disabled={!complete || !dirty} />
          <T v="small" style={{ textAlign: 'center' }}>Modifiable jusqu'à {fmtDayTime(lastMinute(album.locks_at!))}.</T>
        </>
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
                  <T v="small">Ton prono est verrouillé. Rendez-vous vendredi.</T>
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
            <Row key={o.user_id} gap={12} style={{ paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12, backgroundColor: o.user_id === uid ? c.sand : c.surface }}>
              <Avatar pseudo={o.pseudo} me={o.user_id === uid} size={32} />
              <View style={{ flex: 1 }}>
                <T v="label">{o.pseudo}</T>
                <T v="small" style={{ fontSize: 11 }}>
                  {fmtInt(o.physical)} · {fmtInt(o.download)} · {fmtInt(o.streaming)}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Num size={15}>{fmtInt(o.total)}</Num>
                {o.score ? <T v="small" color={c.success}>+{o.score.points} pts</T> : null}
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
