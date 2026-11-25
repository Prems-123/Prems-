// Ajout / modification d'un album (modérateur).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, Switch, View } from 'react-native';
import { Cover } from '../../components/album';
import { Screen, useToast } from '../../components/Screen';
import { Button, Card, Divider, Field, Loading, Notice, Row, T, TextLink } from '../../components/ui';
import { deleteAlbum, friendlyError, getAlbum, upsertAlbum } from '../../lib/api';
import { confirm } from '../../lib/dialogs';
import { useAuth } from '../../lib/auth';
import { getDeezerAlbum, searchDeezer, shortGenre, type DeezerHit } from '../../lib/deezer';
import { fmtDay, fromSqlDate, parseCount } from '../../lib/format';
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
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [deezerId, setDeezerId] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<DeezerHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [picking, setPicking] = useState<number | null>(null);
  const [dzErr, setDzErr] = useState<string | null>(null);
  const [previous, setPrevious] = useState('');
  const [originalDate, setOriginalDate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getAlbum(id).then((a) => {
      setArtist(a.artist); setTitle(a.title); setGenre(a.genre ?? '');
      setDateText(a.release_date ? toFr(a.release_date) : ''); setNoDate(!a.release_date);
      setCancelled(a.cancelled); setColor(a.cover_color);
      setCoverUrl(a.cover_url); setDeezerId(a.deezer_id);
      setPrevious(a.previous_week1 != null ? String(a.previous_week1) : '');
      setOriginalDate(a.release_date); setLoaded(true);
    }).catch((e) => setErr(friendlyError(e)));
  }, [id]);

  if (!profile?.is_moderator) return <Screen narrow back title="Album"><Notice kind="error">Réservé aux modérateurs.</Notice></Screen>;
  if (!loaded) return <Screen narrow back title="Album">{err ? <Notice kind="error">{err}</Notice> : <Loading />}</Screen>;

  const iso = noDate ? null : parseFrDate(dateText);
  const dateInvalid = !noDate && dateText.length > 0 && !iso;
  const isFriday = iso ? fromSqlDate(iso).getUTCDay() === 5 : true;
  // Fermeture = minuit heure de Paris le jour de sortie ; on affiche la veille 23:59.
  const lockPreview = iso ? `${fmtDay(new Date(fromSqlDate(iso).getTime() - 86_400_000))}, 23:59` : null;
  const dateChanged = !!id && originalDate !== iso;

  const save = async () => {
    setErr(null);
    if (!noDate && !iso) { setErr('Date de sortie invalide (JJ/MM/AAAA).'); return; }
    setBusy(true);
    try {
      await upsertAlbum({
        artist: artist.trim(), title: title.trim(), genre: genre.trim() || null, release_date: iso,
        cancelled, cover_color: color, cover_url: coverUrl, deezer_id: deezerId, previous_week1: parseCount(previous),
      }, id);
      toast(id ? 'Album mis à jour.' : 'Album ajouté. Les pronos sont ouverts.');
      router.back();
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const search = async () => {
    setDzErr(null);
    setSearching(true);
    try { setHits(await searchDeezer(query)); } catch (e) { setDzErr(friendlyError(e)); } finally { setSearching(false); }
  };

  /** Préremplit le formulaire depuis la fiche Deezer (les champs restent modifiables). */
  const pick = async (h: DeezerHit) => {
    setDzErr(null);
    setPicking(h.id);
    try {
      const a = await getDeezerAlbum(h.id);
      setArtist(a.artist); setTitle(a.title); setCoverUrl(a.cover_xl); setDeezerId(a.id);
      const g = shortGenre(a.genre);
      if (g) setGenre(g);
      if (a.release_date && a.release_date !== '0000-00-00') { setDateText(toFr(a.release_date)); setNoDate(false); }
      setHits(null);
    } catch (e) {
      setDzErr(friendlyError(e));
    } finally {
      setPicking(null);
    }
  };

  const remove = () => confirm('Supprimer cet album ?', 'Les pronos, résultats et points liés seront effacés définitivement. Préfère « Sortie annulée » si l\'album a été annoncé.', 'Supprimer', async () => { try { await deleteAlbum(id!); router.back(); } catch (e) { toast(friendlyError(e), 'err'); } }, true);

  return (
    <Screen narrow back kicker="Modération" title={id ? 'Modifier l\'album' : 'Nouvel album'}>
      <Card padding={16}>
        <View style={{ gap: 12 }}>
          <T v="h2">Importer depuis Deezer</T>
          <Row gap={8} style={{ alignItems: 'flex-end' }}>
            <Field style={{ flex: 1 }} label="Artiste ou titre" value={query} onChangeText={setQuery} onSubmitEditing={search} placeholder="Laylow Intense" returnKeyType="search" autoCorrect={false} />
            <Button label="Chercher" onPress={search} loading={searching} disabled={query.trim().length < 2} />
          </Row>
          {dzErr ? <Notice kind="error">{dzErr}</Notice> : null}
          {hits && hits.length === 0 ? <T v="small">Aucun album trouvé.</T> : null}
          {hits?.map((h, i) => (
            <View key={h.id} style={{ gap: 10 }}>
              {i > 0 ? <Divider /> : null}
              <Pressable onPress={() => pick(h)} disabled={picking != null} accessibilityRole="button" accessibilityLabel={`Importer ${h.title}, ${h.artist}`}>
                {({ pressed }) => (
                  <Row gap={12} style={{ opacity: pressed || picking === h.id ? 0.6 : 1 }}>
                    <Image source={{ uri: h.cover }} style={{ width: 48, height: 48, borderRadius: 3 }} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T v="h3" numberOfLines={1}>{h.title}</T>
                      <T v="small" numberOfLines={1}>{h.artist} · {h.record_type === 'album' ? 'album' : h.record_type.toUpperCase()}{h.nb_tracks ? ` · ${h.nb_tracks} titres` : ''}</T>
                    </View>
                    <T v="small" color={c.accent}>{picking === h.id ? '…' : 'Importer'}</T>
                  </Row>
                )}
              </Pressable>
            </View>
          ))}
          <T v="small">Pochette, titre, artiste, genre et date sont repris de Deezer. Vérifie la date : Deezer peut afficher une date provisoire.</T>
        </View>
      </Card>

      <Card padding={16}>
        <View style={{ gap: 14 }}>
          {coverUrl ? (
            <Row gap={12}>
              <Cover color={color} url={coverUrl} size={72} />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="small">Pochette importée de Deezer{deezerId ? ` · n° ${deezerId}` : ''}</T>
                <TextLink label="Retirer la pochette" onPress={() => { setCoverUrl(null); setDeezerId(null); }} />
              </View>
            </Row>
          ) : null}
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

          <Field label="1re semaine de l'album précédent (optionnel)" value={previous} onChangeText={setPrevious} keyboardType="number-pad" hint="Affiché comme repère dans la saisie du prono." />

          <View style={{ gap: 8 }}>
            <T v="label" style={{ fontSize: 13 }}>{coverUrl ? 'Couleur de fond (pendant le chargement)' : 'Visuel provisoire'}</T>
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              {COLORS.map((col) => (
                <Pressable key={col} onPress={() => setColor(col)} accessibilityLabel={`Couleur ${col}`} accessibilityState={{ selected: col === color }}
                  style={{ borderWidth: 1.5, borderColor: col === color ? c.text : 'transparent', borderRadius: 8, padding: 3 }}>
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
