// Ajout / modification d'un album (modérateur).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Cover } from '../../components/album';
import { Screen, useToast } from '../../components/Screen';
import { Button, Card, Field, Loading, Notice, Row, T } from '../../components/ui';
import { deleteAlbum, friendlyError, getAlbum, upsertAlbum } from '../../lib/api';
import { confirm } from '../../lib/dialogs';
import { useAuth } from '../../lib/auth';
import { fmtDay, fmtInt, fromSqlDate, parseCount } from '../../lib/format';
import { useTheme } from '../../theme/tokens';

const COLORS = ['#C96F2B', '#B8457A', '#2F7A5A', '#3F6FA8', '#C9B48A', '#6B4FA0', '#D4506B', '#4A8F7B', '#8C6A3F', '#5C7FB8'];

/** "27/11/2026" → "2026-11-27" (ou null si invalide). */
function parseFrDate(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [+m[1], +m[2], +m[3]];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCDate() !== d || dt.getUTCMonth() !== mo - 1) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
const toFr = (iso: string) => iso.split('-').reverse().join('/');

function nextFridays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  d.setDate(d.getDate() + (((5 - d.getDay() + 7) % 7) || 7));
  for (let i = 0; i < n; i++) {
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    d.setDate(d.getDate() + 7);
  }
  return out;
}

export default function AlbumForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { profile } = useAuth();
  const { c } = useTheme();
  const toast = useToast();
  const [loaded, setLoaded] = useState(!id);
  const [artist, setArtist] = useState('');
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('Rap');
  const [dateText, setDateText] = useState('');
  const [noDate, setNoDate] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [color, setColor] = useState(COLORS[0]);
  const [coverUrl, setCoverUrl] = useState('');
  // Album précédent de l'artiste (repère pour les joueurs)
  const [previous, setPrevious] = useState('');
  const [prevTitle, setPrevTitle] = useState('');
  const [prevPhysical, setPrevPhysical] = useState('');
  const [prevDownload, setPrevDownload] = useState('');
  const [prevStreaming, setPrevStreaming] = useState('');
  const [originalDate, setOriginalDate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getAlbum(id).then((a) => {
      setArtist(a.artist); setTitle(a.title); setGenre(a.genre ?? '');
      setDateText(a.release_date ? toFr(a.release_date) : ''); setNoDate(!a.release_date);
      setCancelled(a.cancelled); setColor(a.cover_color); setCoverUrl(a.cover_url ?? '');
      setPrevious(a.previous_week1 != null ? String(a.previous_week1) : '');
      setPrevTitle(a.previous_title ?? '');
      setPrevPhysical(a.previous_physical != null ? String(a.previous_physical) : '');
      setPrevDownload(a.previous_download != null ? String(a.previous_download) : '');
      setPrevStreaming(a.previous_streaming != null ? String(a.previous_streaming) : '');
      setOriginalDate(a.release_date); setLoaded(true);
    }).catch((e) => setErr(friendlyError(e)));
  }, [id]);

  if (!profile?.is_moderator) return <Screen narrow back parents={[{ label: 'Modération', href: '/moderation' }]} title="Album"><Notice kind="error">Réservé aux modérateurs.</Notice></Screen>;
  if (!loaded) return <Screen narrow back parents={[{ label: 'Modération', href: '/moderation' }]} title="Album">{err ? <Notice kind="error">{err}</Notice> : <Loading />}</Screen>;

  const iso = noDate ? null : parseFrDate(dateText);
  const dateInvalid = !noDate && dateText.length > 0 && !iso;
  const isFriday = iso ? fromSqlDate(iso).getUTCDay() === 5 : true;
  // Fermeture = minuit heure de Paris le jour de sortie ; on affiche la veille 23:59.
  const lockPreview = iso ? `${fmtDay(new Date(fromSqlDate(iso).getTime() - 86_400_000))}, 23:59` : null;
  const dateChanged = !!id && originalDate !== iso;

  // Total de l'album précédent : saisi, ou à défaut la somme des 3 canaux s'ils sont tous remplis.
  const pp = parseCount(prevPhysical), pd = parseCount(prevDownload), ps = parseCount(prevStreaming);
  const prevSum = pp != null && pd != null && ps != null ? pp + pd + ps : null;
  const prevTotal = parseCount(previous) ?? prevSum;
  const prevMismatch = prevSum != null && parseCount(previous) != null && parseCount(previous) !== prevSum;

  const save = async () => {
    setErr(null);
    if (!noDate && !iso) { setErr('Date de sortie invalide (JJ/MM/AAAA).'); return; }
    setBusy(true);
    try {
      await upsertAlbum({
        artist: artist.trim(), title: title.trim(), genre: genre.trim() || null, release_date: iso,
        cancelled, cover_color: color, cover_url: coverUrl.trim() || null, previous_week1: prevTotal, previous_title: prevTitle.trim() || null,
        previous_physical: pp, previous_download: pd, previous_streaming: ps,
      }, id);
      toast(id ? 'Album mis à jour.' : 'Album ajouté. Les pronos sont ouverts.');
      router.back();
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () => confirm('Supprimer cet album ?', 'Les pronos, résultats et points liés seront effacés définitivement. Préfère « Sortie annulée » si l\'album a été annoncé.', 'Supprimer', async () => { try { await deleteAlbum(id!); router.back(); } catch (e) { toast(friendlyError(e), 'err'); } }, true);

  return (
    <Screen narrow back parents={[{ label: 'Modération', href: '/moderation' }]} kicker="Modération" title={id ? 'Modifier l\'album' : 'Nouvel album'}>
      <Card padding={16}>
        <View style={{ gap: 16 }}>
          <Field label="Artiste" value={artist} onChangeText={setArtist} placeholder="Nora Kessi" />
          <Field label="Titre de l'album" value={title} onChangeText={setTitle} placeholder="Béton doux" />
          <Field label="Genre" value={genre} onChangeText={setGenre} placeholder="Rap" />

          <Row style={{ justifyContent: 'space-between' }}>
            <T v="label">Date de sortie inconnue</T>
            <Switch value={noDate} onValueChange={setNoDate} trackColor={{ true: c.text }} />
          </Row>
          {!noDate && (
            <>
              <Field label="Date de sortie (JJ/MM/AAAA)" value={dateText} onChangeText={setDateText} placeholder="27/11/2026" keyboardType="numbers-and-punctuation"
                error={dateInvalid ? 'Format attendu : JJ/MM/AAAA' : null}
                hint={lockPreview ? `Pronos fermés après le ${lockPreview} (heure de Paris).` : undefined} />
              <Row gap={8} style={{ flexWrap: 'wrap' }}>
                {nextFridays(4).map((f) => (
                  <Button key={f} small kind="secondary" label={fmtDay(fromSqlDate(f))} onPress={() => setDateText(toFr(f))} />
                ))}
              </Row>
              {iso && !isFriday && <Notice kind="warning">Ce n'est pas un vendredi. Vérifie la date annoncée.</Notice>}
            </>
          )}
          {dateChanged && (
            <Notice kind="warning">
              Date modifiée : les pronos déjà faits restent valides et la fermeture suit la nouvelle date. Si la sortie est
              repoussée, les joueurs peuvent à nouveau modifier leur prono. Préviens ta communauté.
            </Notice>
          )}

          <View style={{ gap: 12, paddingTop: 4 }}>
            <View>
              <T v="label">Album précédent de l'artiste (optionnel)</T>
              <T v="small">Ses ventes de 1re semaine, affichées aux joueurs comme repère : sous chaque jauge et à côté du total.</T>
            </View>
            <Field label="Titre de l'album précédent" value={prevTitle} onChangeText={setPrevTitle} placeholder="L'Étrange Histoire de Mr. Anderson" maxLength={120} />
            <Row gap={10} style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <Field style={{ flexGrow: 1, flexBasis: 140 }} label="Physique" value={prevPhysical} onChangeText={setPrevPhysical} keyboardType="number-pad" />
              <Field style={{ flexGrow: 1, flexBasis: 140 }} label="Téléchargement" value={prevDownload} onChangeText={setPrevDownload} keyboardType="number-pad" />
              <Field style={{ flexGrow: 1, flexBasis: 140 }} label="Streaming (éq. ventes)" value={prevStreaming} onChangeText={setPrevStreaming} keyboardType="number-pad" />
            </Row>
            <Field label="Total 1re semaine" value={previous} onChangeText={setPrevious} keyboardType="number-pad"
              placeholder={prevSum != null ? String(prevSum) : ''}
              hint={prevSum != null && !previous.trim() ? `Calculé automatiquement : ${fmtInt(prevSum)}.` : 'Si seul le total est connu, remplis uniquement cette case.'} />
            {prevMismatch && <Notice kind="warning">Le total saisi ne correspond pas à la somme des 3 canaux ({fmtInt(prevSum!)}). Vérifie les chiffres.</Notice>}
          </View>

          <Row gap={12} style={{ alignItems: 'flex-start' }}>
            <Cover color={color} url={coverUrl.trim() || null} size={64} />
            <Field style={{ flex: 1 }} label="Pochette (optionnel)" value={coverUrl} onChangeText={setCoverUrl} placeholder="https://… ou /covers/…" autoCapitalize="none" autoCorrect={false}
              error={coverUrl.trim() && !/^(\/|https:\/\/)/.test(coverUrl.trim()) ? 'Adresse https:// ou chemin /covers/…' : null} />
          </Row>

          <View style={{ gap: 8 }}>
            <T v="label" style={{ fontSize: 13 }}>Couleur (sans pochette ou pendant le chargement)</T>
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              {COLORS.map((col) => (
                <Pressable key={col} onPress={() => setColor(col)} accessibilityLabel={`Couleur ${col}`} accessibilityState={{ selected: col === color }}
                  style={{ borderWidth: 1.5, borderColor: col === color ? c.text : 'transparent', borderRadius: 8, padding: 4 }}>
                  <Cover color={col} size={40} />
                </Pressable>
              ))}
            </Row>
          </View>

          {id && (
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <T v="label">Sortie annulée</T>
                <T v="small">Pronos fermés, aucun point.</T>
              </View>
              <Switch value={cancelled} onValueChange={setCancelled} trackColor={{ true: c.error }} />
            </Row>
          )}

          {err ? <Notice kind="error">{err}</Notice> : null}
          <Button label={id ? 'Enregistrer' : 'Ajouter et ouvrir les pronos'} onPress={save} loading={busy} disabled={!artist.trim() || !title.trim() || dateInvalid} />
        </View>
      </Card>
      {id && <Button kind="tertiary" label="Supprimer l'album" onPress={remove} />}
    </Screen>
  );
}
