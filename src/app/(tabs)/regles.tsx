// Règles du jeu et de comptabilisation du SNEP (texte dans src/content/regles.ts).
import { Linking, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Card, Divider, Notice, Row, T, TextLink } from '../../components/ui';
import { REGLES_RELUES, SECTIONS, type Block } from '../../content/regles';
import { useTheme } from '../../theme/tokens';

const SNEP_URL = 'https://snepmusique.com/top-radios/a-propos-des-tops/';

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
  return (
    <Card outline padding={14}>
      <View style={{ gap: 8 }}>
        <T v="caption">{b.title}</T>
        {b.lines.map(([l, v]) => (
          <Row key={l} style={{ justifyContent: 'space-between' }}>
            <T v="small" style={{ flex: 1 }}>{l}</T>
            <T v="num" style={{ fontSize: 14 }}>{v}</T>
          </Row>
        ))}
        <Divider strong />
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T v="small" color={c.text} style={{ flex: 1 }}>{b.result[0]}</T>
          <T v="h2" style={{ fontSize: 30, lineHeight: 34 }}>{b.result[1]}</T>
        </Row>
      </View>
    </Card>
  );
}

export default function Regles() {
  return (
    <Screen narrow kicker="Comment ça marche" title="Les règles">
      {!REGLES_RELUES && (
        <Notice kind="warning">Brouillon en cours de relecture : ce texte peut encore changer.</Notice>
      )}
      <T>
        Prems se règle sur le Top Albums du SNEP, le classement officiel des ventes d'albums en France. Voici, en clair,
        ce qui entre dans le chiffre de la 1re semaine.
      </T>
      {SECTIONS.map((s) => (
        <View key={s.id} style={{ gap: 10, marginTop: 12 }}>
          <T v="h2">{s.title}</T>
          {s.blocks.map((b, i) => <BlockView key={i} b={b} />)}
        </View>
      ))}
      <Divider style={{ marginTop: 16 }} />
      <T v="small">
        Résumé des « Règles applicables aux tops » du SNEP (version applicable depuis le 26 décembre 2025). En cas de
        doute, le texte du SNEP fait foi.
      </T>
      <TextLink label="Lire les règles sur le site du SNEP" onPress={() => Linking.openURL(SNEP_URL)} />
    </Screen>
  );
}
