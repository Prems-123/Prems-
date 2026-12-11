// Saisie d'un canal du prono : champ exact à l'unité, boutons −/+ (appui long
// = accélération) et curseur pour viser vite. Le curseur est linéaire : la
// graduation est régulière d'un bout à l'autre de la jauge. Un repère optionnel
// montre le chiffre de l'album précédent de l'artiste. Le composant ne connaît
// pas les règles de points : il renvoie un entier.
import { useEffect, useRef, useState } from 'react';
import { Platform, TextInput, View, type GestureResponderEvent, type ViewStyle } from 'react-native';
import { fmtInt, parseCount } from '../lib/format';
import type { Channel } from '../lib/scoring';
import { font, radius, useTheme } from '../theme/tokens';
import { IconButton, Row, T } from './ui';

export type ChannelSpec = {
  key: Channel;
  label: string;
  hint: string;
  max: number; // bout de la jauge (on peut taper plus haut dans le champ)
  snap: number; // arrondi du curseur uniquement (le champ reste à l'unité)
  ticks: { value: number; label: string }[];
};

/** Graduations régulières : 0, 1/4, 1/2, 3/4 et le bout de la jauge. */
function quarters(max: number, unit: (v: number) => string) {
  return [0.25, 0.5, 0.75, 1].map((f) => ({ value: max * f, label: unit(max * f) }));
}
const k = (v: number) => `${v / 1000} k`;

export const CHANNEL_SPECS: ChannelSpec[] = [
  {
    key: 'physical', label: 'Physique', hint: 'CD, vinyles, cassettes',
    max: 200_000, snap: 500, ticks: quarters(200_000, k),
  },
  {
    key: 'download', label: 'Téléchargement', hint: 'Rarement plus de 500',
    max: 2000, snap: 10, ticks: quarters(2000, (v) => (v >= 1000 ? `${(v / 1000).toLocaleString('fr-FR')} k` : String(v))),
  },
  {
    key: 'streaming', label: 'Streaming',
    hint: 'En équivalents ventes',
    max: 300_000, snap: 500, ticks: quarters(300_000, k),
  },
];

function toPos(v: number, s: ChannelSpec): number {
  return Math.min(1, Math.max(0, v / s.max));
}

function fromPos(p: number, s: ChannelSpec): number {
  if (p <= 0.005) return 0;
  return Math.round((p * s.max) / s.snap) * s.snap;
}

// Web : pas de sélection de texte pendant le glissement, défilement vertical conservé au doigt.
const WEB_SLIDER = { cursor: 'pointer', userSelect: 'none', touchAction: 'pan-y' } as unknown as ViewStyle;

/** Pas des boutons −/+ : à l'unité, puis plus gros quand on reste appuyé. */
const BURST = [1, 1, 1, 5, 10, 10, 50, 100];

export function ChannelInput({ spec, value, onChange, disabled, reference }: {
  spec: ChannelSpec; value: number | null; onChange: (v: number | null) => void; disabled?: boolean;
  /** Chiffre de l'album précédent sur ce canal, affiché comme repère. */
  reference?: number | null;
}) {
  const { c } = useTheme();
  const [text, setText] = useState(value == null ? '' : fmtInt(value));
  const [width, setWidth] = useState(0);
  const valueRef = useRef(value);
  valueRef.current = value;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setText(value == null ? '' : fmtInt(value));
  }, [value]);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const set = (v: number | null) => onChange(v == null ? null : Math.max(0, Math.min(9_999_999, v)));
  const bump = (dir: 1 | -1, step = 1) => set((valueRef.current ?? 0) + dir * step);
  const startBurst = (dir: 1 | -1) => {
    let n = 0;
    timer.current = setInterval(() => { bump(dir, BURST[Math.min(n++ >> 2, BURST.length - 1)]); }, 80);
  };
  const stopBurst = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };

  // Bord gauche du curseur, mémorisé au début du geste : reste juste si le pointeur sort de la piste.
  const left = useRef(0);
  const onTouch = (e: GestureResponderEvent, start = false) => {
    if (!width || disabled) return;
    const { pageX, locationX } = e.nativeEvent;
    if (start) left.current = pageX - locationX;
    set(fromPos(Math.min(1, Math.max(0, (pageX - left.current) / width)), spec));
  };

  const pos = toPos(value ?? 0, spec);
  return (
    <View style={{ gap: 12, opacity: disabled ? 0.6 : 1 }}>
      <Row style={{ justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T v="label" style={{ fontSize: 16 }}>{spec.label}</T>
          <T v="small">{spec.hint}</T>
        </View>
        <Row gap={0} style={{ borderRadius: radius.field, backgroundColor: c.sand, padding: 2 }}>
          <IconButton label={`Retirer 1 en ${spec.label}`} onPress={() => bump(-1)} onLongPress={() => startBurst(-1)} onPressOut={stopBurst} size={40}>
            <T v="label" color={c.text2} style={{ fontSize: 18 }}>−</T>
          </IconButton>
          <TextInput
            value={text}
            editable={!disabled}
            onChangeText={(t) => { setText(t); set(parseCount(t)); }}
            onBlur={() => setText(value == null ? '' : fmtInt(value))}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={c.text3}
            accessibilityLabel={spec.label}
            style={{ width: 80, textAlign: 'center', fontFamily: font.semi, fontSize: 17, color: c.text, fontVariant: ['tabular-nums'], paddingVertical: 4, outlineWidth: 0 }}
          />
          <IconButton label={`Ajouter 1 en ${spec.label}`} onPress={() => bump(1)} onLongPress={() => startBurst(1)} onPressOut={stopBurst} size={40}>
            <T v="label" color={c.text2} style={{ fontSize: 18 }}>+</T>
          </IconButton>
        </Row>
      </Row>
      {reference != null ? (
        <Row gap={6} style={{ marginBottom: -4 }}>
          <View style={{ width: 2, height: 12, borderRadius: 1, backgroundColor: c.accent, opacity: 0.55 }} />
          <T v="small" color={c.accent}>Album précédent : {fmtInt(reference)}</T>
        </Row>
      ) : null}
      {/* Curseur */}
      <View
        style={[{ height: 40, justifyContent: 'flex-start' }, Platform.OS === 'web' ? WEB_SLIDER : null]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        onResponderGrant={(e) => onTouch(e, true)}
        onResponderMove={(e) => onTouch(e)}
        onResponderTerminationRequest={() => false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${spec.label}, curseur`}
        accessibilityValue={{ text: value == null ? 'vide' : fmtInt(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => set(fromPos(Math.min(1, Math.max(0, pos + (e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05))), spec))}
      >
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 10, height: 4, borderRadius: 2, backgroundColor: c.line, overflow: 'hidden' }}>
          <View style={{ height: '100%', width: `${pos * 100}%`, backgroundColor: c.primary }} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: `${pos * 100}%`, marginLeft: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF', boxShadow: '0px 1px 4px rgba(0,0,0,0.25)' }} />
        {reference != null ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 4, left: `${toPos(reference, spec) * 100}%`, marginLeft: -1, width: 2, height: 16, borderRadius: 1, backgroundColor: c.accent, opacity: 0.55 }} />
        ) : null}
        {spec.ticks.map((t) => (
          <View key={t.value} pointerEvents="none" style={toPos(t.value, spec) >= 1
            ? { position: 'absolute', top: 22, right: 0, alignItems: 'flex-end' }
            : { position: 'absolute', top: 22, left: `${toPos(t.value, spec) * 100}%`, alignItems: 'center', width: 50, marginLeft: -25 }}>
            <T v="small" style={{ fontSize: 10 }}>{t.label}</T>
          </View>
        ))}
      </View>
    </View>
  );
}
