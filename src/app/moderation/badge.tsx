// Création / modification d'un badge (modérateur) : nom, description, emoji,
// règle choisie dans la liste et ses réglages, badge de la honte, actif.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { Screen, useToast } from '../../components/Screen';
import { Button, Card, Field, Loading, Notice, Row, T } from '../../components/ui';
import { deleteBadge, friendlyError, getBadge, upsertBadge } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { parseRule, RULES, type RuleType } from '../../lib/badges';
import { confirm } from '../../lib/dialogs';
import { parseCount } from '../../lib/format';
import { useTheme } from '../../theme/tokens';

const TYPES = Object.keys(RULES) as RuleType[];
const defaults = (t: RuleType) => Object.fromEntries(RULES[t].params.map((p) => [p.key, String(p.default)]));

export default function BadgeForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { profile } = useAuth();
  const { c } = useTheme();
  const toast = useToast();
  const [loaded, setLoaded] = useState(!id);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState('🏅');
  const [type, setType] = useState<RuleType>('predictions_count');
  const [params, setParams] = useState<Record<string, string>>(defaults('predictions_count'));
  const [shame, setShame] = useState(false);
  const [active, setActive] = useState(true);
  const [position, setPosition] = useState('200');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getBadge(id).then((b) => {
      setName(b.name); setDescription(b.description); setEmoji(b.emoji); setShame(b.shame); setActive(b.active);
      setPosition(String(b.position));
      const r = parseRule(b.rule);
      if (r) {
        setType(r.type);
        setParams(Object.fromEntries(RULES[r.type].params.map((p) => [p.key, String((r as unknown as Record<string, number>)[p.key])])));
      }
      setLoaded(true);
    }).catch((e) => setErr(friendlyError(e)));
  }, [id]);

  const parents = [{ label: 'Modération', href: '/moderation' }, { label: 'Badges', href: '/moderation/badges' }];
  if (!profile?.is_moderator) return <Screen narrow back parents={parents} title="Badge"><Notice kind="error">Réservé aux modérateurs.</Notice></Screen>;
  if (!loaded) return <Screen narrow back parents={parents} title="Badge">{err ? <Notice kind="error">{err}</Notice> : <Loading />}</Screen>;

  const def = RULES[type];
  const values = Object.fromEntries(def.params.map((p) => [p.key, parseCount(params[p.key] ?? '')]));
  const invalidParam = def.params.find((p) => values[p.key] == null || (values[p.key] as number) < p.min);
  const ruleText = invalidParam ? null : def.describe(values as Record<string, number>);
  const canSave = name.trim() && description.trim() && emoji.trim() && !invalidParam;

  const pick = (t: RuleType) => { setType(t); setParams(defaults(t)); };

  const save = async () => {
    if (!canSave) return;
    setErr(null);
    setBusy(true);
    try {
      await upsertBadge({
        name: name.trim(), description: description.trim(), emoji: emoji.trim(),
        rule: { type, ...values }, shame, active, position: parseCount(position) ?? 200,
      }, id);
      toast(id ? 'Badge mis à jour.' : 'Badge créé.');
      router.back();
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () => confirm('Supprimer ce badge ?', 'Il disparaîtra pour tous les joueurs. Pour le retirer temporairement, désactive-le plutôt.', 'Supprimer',
    async () => { try { await deleteBadge(id!); router.back(); } catch (e) { toast(friendlyError(e), 'err'); } }, true);

  return (
    <Screen narrow back parents={parents} kicker="Modération" title={id ? 'Modifier le badge' : 'Nouveau badge'}>
      {/* Aperçu */}
      <Card padding={16}>
        <Row gap={14}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: shame ? c.errorBg : c.successBg, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 32 }}>{emoji || '?'}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="h3">{name || 'Nom du badge'}</T>
            <T v="small">{description || 'Description affichée aux joueurs'}</T>
            <T v="small" color={ruleText ? c.text2 : c.error} style={{ fontSize: 11 }}>
              Règle : {ruleText ?? 'réglages incomplets'}
            </T>
          </View>
        </Row>
      </Card>

      <Card padding={16}>
        <View style={{ gap: 14 }}>
          <Field label="Nom" value={name} onChangeText={setName} placeholder="Deux frères" maxLength={60} />
          <Field label="Description (vue par les joueurs)" value={description} onChangeText={setDescription} placeholder="Sois dans 3 ligues avec la même personne." maxLength={200} />
          <Field label="Emoji" value={emoji} onChangeText={setEmoji} placeholder="🏅" maxLength={16} hint="Colle un emoji (sur téléphone : clavier emoji ; sur ordinateur : Windows + . ou Ctrl + Cmd + Espace sur Mac)." />
        </View>
      </Card>

      <Card padding={16}>
        <View style={{ gap: 12 }}>
          <T v="label">Comment le débloquer ?</T>
          <View style={{ gap: 8 }}>
            {TYPES.map((t) => (
              <View key={t} style={{ borderWidth: 1, borderColor: type === t ? c.primary : c.line, backgroundColor: type === t ? c.infoBg : c.surface, borderRadius: 10 }}>
                <Pressable onPress={() => pick(t)} accessibilityRole="radio" accessibilityState={{ selected: type === t }}
                  style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
                  <T v="label" style={{ fontSize: 14 }}>{RULES[t].label}</T>
                </Pressable>
                {/* Réglages de la règle choisie, juste dessous. */}
                {type === t && def.params.length > 0 ? (
                  <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 10 }}>
                    {def.params.map((p) => (
                      <Field key={p.key} label={`${p.label}${p.unit ? ` (${p.unit})` : ''}`} value={params[p.key] ?? ''} keyboardType="number-pad"
                        onChangeText={(v) => setParams((s) => ({ ...s, [p.key]: v }))}
                        error={invalidParam?.key === p.key && (params[p.key] ?? '') !== '' ? `Minimum ${p.min}` : null}
                        hint={type === 'close_calls' && p.key === 'max_gap_pct' ? '0 = prono exact à l\'unité près.' : undefined} />
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      </Card>

      <Card padding={16}>
        <View style={{ gap: 14 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <T v="label">Badge de la honte</T>
              <T v="small">Affiché en rouge : pour les badges qui chambrent.</T>
            </View>
            <Switch value={shame} onValueChange={setShame} trackColor={{ true: c.error }} />
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <T v="label">Actif</T>
              <T v="small">Désactivé, le badge est caché aux joueurs.</T>
            </View>
            <Switch value={active} onValueChange={setActive} trackColor={{ true: c.primary }} />
          </Row>
          <Field label="Ordre d'affichage" value={position} onChangeText={setPosition} keyboardType="number-pad" hint="Plus petit = affiché en premier (les badges de départ vont de 10 à 110)." />
        </View>
      </Card>

      {err ? <Notice kind="error">{err}</Notice> : null}
      <Button label={id ? 'Enregistrer' : 'Créer le badge'} onPress={save} loading={busy} disabled={!canSave} />
      {id && <Button kind="tertiary" label="Supprimer le badge" onPress={remove} />}
    </Screen>
  );
}
