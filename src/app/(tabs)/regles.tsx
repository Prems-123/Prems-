// Règles : infographie « Comment le SNEP compte » puis règles de points de Prems.
// Tous les textes sont dans src/content/regles.ts.
import { Linking, View } from 'react-native';
import { Icon, type IconName } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { Card, Divider, Notice, Row, T, TextLink } from '../../components/ui';
import {
  EDITIONS, EXCLUDED, FREE_STREAMS, REGLES_RELUES, SECTIONS, SNEP_CHANNELS, STREAMING_EXAMPLE, STREAMING_STEPS,
  TOP_ALBUMS_NOTE, WEEK, WEEK_NOTE, type Block, type SnepChannel,
} from '../../content/regles';
import { fmtInt } from '../../lib/format';
import { font, useTheme } from '../../theme/tokens';

const SNEP_URL = 'https://snepmusique.com/top-radios/a-propos-des-tops/';

const ICON: Record<SnepChannel['key'], IconName> = { physical: 'disque', download: 'telecharger', streaming: 'streaming' };

/** Une teinte par canal, pour les reconnaître d'un coup d'œil. */
function useHues() {
  const { isDark } = useTheme();
  return isDark
    ? { physical: '#4C95FF', download: '#B08CFF', streaming: '#30D158' }
    : { physical: '#0A66D6', download: '#6B3FC9', streaming: '#1E7F4F' };
}

/** Pastille ronde teintée avec l'icône du canal. */
function Badge({ k, size = 44 }: { k: SnepChannel['key']; size?: number }) {
  const hue = useHues()[k];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: `${hue}1F`, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={ICON[k]} size={size * 0.5} color={hue} stroke={1.9} />
    </View>
  );
}

/** En-tête : Physique + Téléchargement + Streaming = ventes de 1re semaine. */
function Equation() {
  const { c } = useTheme();
  const op = (s: string) => <T style={{ fontFamily: font.bold, fontSize: 22, color: c.text3, textAlign: 'center' }}>{s}</T>;
  return (
    <Card padding={18}>
      <View style={{ gap: 14 }}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          {SNEP_CHANNELS.map((ch, i) => (
            <View key={ch.key} style={{ alignItems: 'center', gap: 10 }}>
              {i > 0 ? op('+') : null}
              <Row gap={10}>
                <Badge k={ch.key} size={40} />
                <T v="h3">{ch.key === 'streaming' ? 'Streaming équivalent vente' : ch.label}</T>
              </Row>
            </View>
          ))}
        </View>
        {op('=')}
        <View style={{ alignItems: 'center', gap: 2 }}>
          <T v="h1" style={{ fontSize: 26, lineHeight: 32, textAlign: 'center' }}>Ventes de la 1re semaine</T>
          <T v="small" style={{ textAlign: 'center' }}>Le chiffre du Top Albums du SNEP, celui que tu pronostiques.</T>
        </View>
      </View>
    </Card>
  );
}

/** Carte d'un canal : la règle en grand, des exemples en pastilles, une précision. */
function ChannelCard({ ch, step }: { ch: SnepChannel; step: number }) {
  const { c } = useTheme();
  const hue = useHues()[ch.key];
  return (
    <Card padding={18}>
      <View style={{ gap: 12 }}>
        <Row gap={12}>
          <Badge k={ch.key} />
          <View style={{ flex: 1 }}>
            <T v="small" color={hue} style={{ fontFamily: font.semi }}>{step}. {ch.label}</T>
            <T v="h2" style={{ fontSize: 22, lineHeight: 28 }}>{ch.rule}</T>
          </View>
        </Row>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {ch.examples.map((e) => (
            <View key={e} style={{ backgroundColor: c.sand, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <T v="small" color={c.text2}>{e}</T>
            </View>
          ))}
        </Row>
        <Bullets items={ch.facts} />
      </View>
    </Card>
  );
}

/** Puces courtes « bon à savoir ». */
function Bullets({ items, cross }: { items: string[]; cross?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {items.map((it) => (
        <Row key={it} gap={10} style={{ alignItems: 'flex-start' }}>
          {cross ? (
            <View style={{ marginTop: 2 }}><Icon name="croix" size={14} color={c.error} stroke={2.2} /></View>
          ) : (
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.text3, marginTop: 7, marginHorizontal: 4 }} />
          )}
          <T v="small" color={c.text2} style={{ flex: 1 }}>{it}</T>
        </Row>
      ))}
    </View>
  );
}

/** Frise de la semaine : fermeture des pronos, sortie, fin de semaine, publication. */
function WeekTimeline() {
  const { c } = useTheme();
  return (
    <Card padding={18}>
      <View style={{ gap: 14 }}>
        <T v="h2">La semaine qui compte</T>
        <View>
          {WEEK.map((w, i) => {
            const counting = i === 1 || i === 2;
            const last = i === WEEK.length - 1;
            return (
              <Row key={w.day} gap={14} style={{ alignItems: 'stretch' }}>
                <View style={{ alignItems: 'center', width: 14 }}>
                  <View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 3, backgroundColor: counting ? c.primary : c.surface, borderWidth: 2, borderColor: counting ? c.primary : c.text3 }} />
                  {!last ? <View style={{ flex: 1, width: 2, backgroundColor: i === 1 ? c.primary : c.line, marginVertical: 2 }} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: last ? 0 : 14 }}>
                  <T v="h3">{w.day}</T>
                  <T v="small">{w.label}</T>
                </View>
              </Row>
            );
          })}
        </View>
        <View style={{ backgroundColor: c.sand, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 }}>
          <T v="small" color={c.text2}>En bleu : les 7 jours comptés. {WEEK_NOTE}</T>
        </View>
      </View>
    </Card>
  );
}

/** 7 écoutes gratuites = 1 écoute payante, en pictogrammes. */
function FreeStreams() {
  const { c } = useTheme();
  const hue = useHues().streaming;
  const dot = (filled: boolean, k: number) => (
    <View key={k} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: filled ? hue : 'transparent', borderWidth: 2, borderColor: hue }} />
  );
  return (
    <View style={{ gap: 8 }}>
      <Row gap={10}>
        <Row gap={4}>{Array.from({ length: FREE_STREAMS.ratio }, (_, k) => dot(false, k))}</Row>
        <T style={{ fontFamily: font.bold, color: c.text3 }}>=</T>
        {dot(true, 99)}
      </Row>
      <T v="h3">{FREE_STREAMS.ratio} écoutes gratuites = 1 écoute payante</T>
      <T v="small">{FREE_STREAMS.text}</T>
    </View>
  );
}

/** Le calcul du streaming en trois étapes reliées, puis un exemple chiffré. */
function StreamingCalc() {
  const { c } = useTheme();
  const hue = useHues().streaming;
  const { total, topTrack, divisor } = STREAMING_EXAMPLE;
  const kept = total - topTrack / 2;
  return (
    <Card padding={18}>
      <View style={{ gap: 16 }}>
        <T v="h2">Le calcul du streaming</T>
        <View>
          {STREAMING_STEPS.map((s, i) => (
            <Row key={s.title} gap={14} style={{ alignItems: 'stretch' }}>
              <View style={{ alignItems: 'center', width: 28 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: hue, alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ fontFamily: font.bold, fontSize: 14, color: '#FFFFFF' }}>{i + 1}</T>
                </View>
                {i < STREAMING_STEPS.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: `${hue}40`, marginVertical: 4 }} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: i < STREAMING_STEPS.length - 1 ? 18 : 0, gap: 2 }}>
                <T v="h3">{s.title}</T>
                <T v="small">{s.detail}</T>
              </View>
            </Row>
          ))}
        </View>

        <FreeStreams />

        <View style={{ backgroundColor: c.sand, borderRadius: 12, padding: 14, gap: 8 }}>
          <T v="small" color={c.text} style={{ fontFamily: font.semi }}>Exemple</T>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="small" style={{ flex: 1 }}>Streams de tous les titres</T>
            <T v="num" style={{ fontSize: 14 }}>{fmtInt(total)}</T>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="small" style={{ flex: 1 }}>Titre le plus écouté : {fmtInt(topTrack)} ÷ 2</T>
            <T v="num" style={{ fontSize: 14 }}>− {fmtInt(topTrack / 2)}</T>
          </Row>
          <Divider />
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="small" style={{ flex: 1 }}>Total retenu</T>
            <T v="num" style={{ fontSize: 14 }}>{fmtInt(kept)}</T>
          </Row>
          <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <T v="small" color={c.text} style={{ flex: 1 }}>÷ {fmtInt(divisor)} = ventes en streaming</T>
            <T style={{ fontFamily: font.bold, fontSize: 28, color: hue, fontVariant: ['tabular-nums'] }}>{fmtInt(kept / divisor)}</T>
          </Row>
        </View>
      </View>
    </Card>
  );
}

function BlockView({ b }: { b: Block }) {
  const { c } = useTheme();
  if (b.kind === 'p') return <T>{b.text}</T>;
  if (b.kind === 'list') {
    return (
      <View style={{ gap: 6 }}>
        {b.items.map((it, i) => (
          <Row key={i} gap={10} style={{ alignItems: 'flex-start' }}>
            <T style={{ width: 14, color: c.text3 }}>{i + 1}.</T>
            <T style={{ flex: 1 }}>{it}</T>
          </Row>
        ))}
      </View>
    );
  }
  return null;
}

/** Grand intertitre qui sépare les deux parties de la page. */
function PartTitle({ n, title, sub }: { n: number; title: string; sub: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 2, marginTop: 16, paddingHorizontal: 4 }}>
      <T v="small" color={c.accent} style={{ fontFamily: font.semi }}>Partie {n}</T>
      <T v="h1" style={{ fontSize: 28, lineHeight: 34 }}>{title}</T>
      <T v="small">{sub}</T>
    </View>
  );
}

export default function Regles() {
  return (
    <Screen narrow kicker="Comment ça marche" title="Les règles">
      {!REGLES_RELUES && (
        <Notice kind="warning">Brouillon en cours de relecture : ce texte peut encore changer.</Notice>
      )}

      <PartTitle n={1} title="Comment le SNEP compte" sub="Les règles officielles qui font le chiffre de la 1re semaine." />
      <Equation />
      <WeekTimeline />
      {SNEP_CHANNELS.map((ch, i) => <ChannelCard key={ch.key} ch={ch} step={i + 1} />)}
      <StreamingCalc />
      <Card padding={18}>
        <View style={{ gap: 12 }}>
          <T v="h2">{EDITIONS.title}</T>
          <Bullets items={EDITIONS.facts} />
        </View>
      </Card>
      <Card padding={18}>
        <View style={{ gap: 12 }}>
          <T v="h2">Ce qui ne compte pas</T>
          <Bullets items={EXCLUDED} cross />
          <Divider />
          <T v="small">{TOP_ALBUMS_NOTE}</T>
        </View>
      </Card>
      <T v="small" style={{ paddingHorizontal: 4 }}>
        Résumé simplifié des règles du SNEP. En cas de doute, le texte du SNEP fait foi.
      </T>
      <TextLink label="Lire les règles sur le site du SNEP" onPress={() => Linking.openURL(SNEP_URL)} style={{ paddingHorizontal: 4 }} />

      <PartTitle n={2} title="Les points sur Prems" sub="Comment tes pronos sont notés." />
      {SECTIONS.map((s) => (
        <Card key={s.id} padding={18}>
          <View style={{ gap: 10 }}>
            <T v="h2">{s.title}</T>
            {s.blocks.map((b, i) => <BlockView key={i} b={b} />)}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
