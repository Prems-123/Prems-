// FAQ : questions-réponses par thème, chaque réponse se déplie au clic.
// Les textes et les données des infographies sont dans src/content/faq.ts.
// /faq?q=<id> ouvre directement une question (ex. depuis la page d'un album).
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Icon, type IconName } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { Card, Divider, Notice, Row, SectionTitle, T, TextLink } from '../../components/ui';
import {
  EDITIONS, EXCLUDED, FAQ, FREE_STREAMS, REGLES_RELUES, SNEP_CHANNELS, STREAMING_EXAMPLE, STREAMING_STEPS,
  TOP_ALBUMS_NOTE, WEEK, WEEK_NOTE, type FaqItem, type FaqVisual, type SnepChannel,
} from '../../content/faq';
import { fmtInt } from '../../lib/format';
import { scorePrediction } from '../../lib/scoring';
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
    <View style={{ backgroundColor: c.sand, borderRadius: 12, padding: 16 }}>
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
    </View>
  );
}

/** Carte d'un canal : la règle en grand, des exemples en pastilles, une précision. */
function ChannelBlock({ ch, step }: { ch: SnepChannel; step: number }) {
  const { c } = useTheme();
  const hue = useHues()[ch.key];
  return (
    <View>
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
    </View>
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
    <View>
      <View style={{ gap: 14 }}>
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
    </View>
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
    <View>
      <View style={{ gap: 16 }}>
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
    </View>
  );
}

/** Points selon l'écart sur le total, calculés avec le vrai barème (bonne répartition). */
function PointsTable() {
  const { c } = useTheme();
  const real = { physical: 6000, download: 200, streaming: 18800 };
  const at = (f: number) => scorePrediction(
    { physical: Math.round(real.physical * f), download: Math.round(real.download * f), streaming: Math.round(real.streaming * f) },
    { mode: 'detail', ...real },
  ).points;
  const rows: [string, number][] = [['Pile', 1], ['± 5 %', 1.05], ['± 10 %', 1.1], ['± 25 %', 1.25], ['± 50 %', 1.5]];
  return (
    <View style={{ backgroundColor: c.sand, borderRadius: 12, padding: 14, gap: 8 }}>
      <T v="small" color={c.text} style={{ fontFamily: font.semi }}>Écart sur le total → points (avec une bonne répartition)</T>
      {rows.map(([label, f]) => (
        <Row key={label} style={{ justifyContent: 'space-between' }}>
          <T v="small" style={{ flex: 1 }}>{label}</T>
          <T v="num" style={{ fontSize: 14 }}>{fmtInt(at(f))} pts</T>
        </Row>
      ))}
    </View>
  );
}

const SNEP_URL_LINK = <TextLink label="Lire les règles sur le site du SNEP" onPress={() => Linking.openURL(SNEP_URL)} />;

/** Infographie affichée sous le texte d'une réponse. */
function Visual({ v }: { v: FaqVisual }) {
  const { c } = useTheme();
  switch (v) {
    case 'equation': return <Equation />;
    case 'week': return <WeekTimeline />;
    case 'points': return <PointsTable />;
    case 'streaming': return <StreamingCalc />;
    case 'channels':
      return (
        <View style={{ gap: 16 }}>
          {SNEP_CHANNELS.map((ch, i) => (
            <View key={ch.key} style={{ gap: 16 }}>
              {i > 0 ? <Divider /> : null}
              <ChannelBlock ch={ch} step={i + 1} />
            </View>
          ))}
        </View>
      );
    case 'editions': return <Bullets items={EDITIONS.facts} />;
    case 'excluded':
      return (
        <View style={{ gap: 12 }}>
          <Bullets items={EXCLUDED} cross />
          <Divider />
          <T v="small" color={c.text2}>{TOP_ALBUMS_NOTE}</T>
          <T v="small">Résumé simplifié des règles du SNEP. En cas de doute, le texte du SNEP fait foi.</T>
          {SNEP_URL_LINK}
        </View>
      );
  }
}

/** Une question : touche pour déplier la réponse. */
function Question({ item, open, onToggle }: { item: FaqItem; open: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  return (
    <View>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}
      >
        <T v="h3" style={{ flex: 1 }}>{item.q}</T>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <Icon name="suivant" size={18} color={c.text3} stroke={2} />
        </View>
      </Pressable>
      {open ? (
        <View style={{ gap: 12, paddingBottom: 16 }}>
          {item.a.map((p) => <T key={p} color={c.text2}>{p}</T>)}
          {item.visual ? <Visual v={item.visual} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <Card padding={0} style={{ paddingHorizontal: 18 }}>{children}</Card>
    </>
  );
}

export default function Faq() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  // Plusieurs réponses peuvent rester ouvertes ; ?q=<id> en ouvre une d'office.
  const [open, setOpen] = useState<Set<string>>(() => new Set(q ? [q] : []));
  const toggle = (id: string) => setOpen((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  // Lien direct vers une question : on l'ouvre et on descend jusqu'à elle.
  useEffect(() => {
    if (!q) return;
    setOpen((prev) => new Set(prev).add(q));
    if (Platform.OS !== 'web') return;
    const t = setTimeout(() => document.getElementById(`faq-${q}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 150);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <Screen narrow kicker="Questions fréquentes" title="FAQ">
      {!REGLES_RELUES && (
        <Notice kind="warning">Brouillon en cours de relecture : ces réponses peuvent encore changer.</Notice>
      )}
      {FAQ.map((topic) => (
        <Topic key={topic.title} title={topic.title}>
          {topic.items.map((item, i) => (
            <View key={item.id} nativeID={`faq-${item.id}`} style={{ scrollMarginTop: 16 } as object}>
              {i > 0 ? <Divider /> : null}
              <Question item={item} open={open.has(item.id)} onToggle={() => toggle(item.id)} />
            </View>
          ))}
        </Topic>
      ))}
    </Screen>
  );
}
