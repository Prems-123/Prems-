// Saisie d'un canal du prono : champ exact à l'unité, boutons −/+ (appui long
// = accélération) et curseur pour viser vite. Le composant ne connaît pas les
// règles de points : il renvoie un entier.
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
  scale: 'linear' | 'log';
  min: number; // pour le log : plus petite valeur non nulle du curseur
  max: number;
  snap: number; // arrondi du curseur uniquement (le champ reste à l'unité)
  ticks: { value: number; label: string }[];
};

export const CHANNEL_SPECS: ChannelSpec[] = [
  {
    key: 'physical', label: 'Physique', hint: 'CD, vinyles, cassettes vendus en 1re semaine.',
    scale: 'log', min: 100, max: 100_000, snap: 10,
    ticks: [{ value: 1000, label: '1 k' }, { value: 5000, label: '5 k' }, { value: 20000, label: '20 k' }],
  },
  {
    key: 'download', label: 'Téléchargement', hint: 'Albums achetés en téléchargement. Rarement plus de 500.',
    scale: 'linear', min: 0, max: 2000, snap: 1,
    ticks: [{ value: 100, label: '100' }, { value: 500, label: '500' }, { value: 1000, label: '1 000' }],
  },
  {
    key: 'streaming', label: 'Streaming · équivalents ventes',
    hint: "Les streams convertis en albums selon la règle du SNEP. Pas le nombre d'écoutes.",
    scale: 'log', min: 500, max: 300_000, snap: 100,
    ticks: [{ value: 5000, label: '5 k' }, { value: 20000, label: '20 k' }, { value: 100000, label: '100 k' }],
  },
];

function toPos(v: number, s: ChannelSpec): number {
  if (s.scale === 'linear') return Math.min(1, Math.max(0, v / s.max));
  if (v <= 0) return 0;
  return Math.min(1, Math.max(0, Math.log(Math.max(v, s.min) / s.min) / Math.log(s.max / s.min)));
}

function fromPos(p: number, s: ChannelSpec): number {
  if (p <= 0.01) return 0;
  const raw = s.scale === 'linear' ? p * s.max : s.min * Math.pow(s.max / s.min, p);
  return Math.round(raw / s.snap) * s.snap;
}

// Web : pas de sélection de texte pendant le glissement, défilement vertical conservé au doigt.
const WEB_SLIDER = { cursor: 'pointer', userSelect: 'none', touchAction: 'pan-y' } as unknown as ViewStyle;

/** Pas des boutons −/+ : à l'unité, puis plus gros quand on reste appuyé. */
const BURST = [1, 1, 1, 5, 10, 10, 50, 100];

export function ChannelInput({ spec, value, onChange, disabled }: {
  spec: ChannelSpec; value: number | null; onChange: (v: number | null) => void; disabled?: boolean;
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
    <View style={{ gap: 8, opacity: disabled ? 0.6 : 1 }}>
      <View>
        <T v="label">{spec.label}</T>
        <T v="small">{spec.hint}</T>
      </View>
      <Row gap={4} style={{ borderWidth: 2, borderColor: c.stroke, borderRadius: radius.field, backgroundColor: c.lavender, padding: 4 }}>
        <IconButton label={`Retirer 1 en ${spec.label}`} onPress={() => bump(-1)} onLongPress={() => startBurst(-1)} onPressOut={stopBurst} size={44} bg="#FFFFFF">
          <T v="label" color="#1B1A2E" style={{ fontSize: 22 }}>−</T>
        </IconButton>
        <TextInput
          value={text}
          editable={!disabled}
          onChangeText={(t) => { setText(t); set(parseCount(t)); }}
          onBlur={() => setText(value == null ? '' : fmtInt(value))}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor="#8E8AA0"
          accessibilityLabel={spec.label}
          style={{ flex: 1, minWidth: 0, textAlign: 'center', fontFamily: font.bodyHeavy, fontSize: 30, color: '#1B1A2E', fontVariant: ['tabular-nums'], paddingVertical: 4 }}
        />
        <IconButton label={`Ajouter 1 en ${spec.label}`} onPress={() => bump(1)} onLongPress={() => startBurst(1)} onPressOut={stopBurst} size={44} bg="#FFFFFF">
          <T v="label" color="#1B1A2E" style={{ fontSize: 22 }}>+</T>
        </IconButton>
      </Row>
      {/* Curseur */}
      <View
        style={[{ height: 56, justifyContent: 'flex-start' }, Platform.OS === 'web' ? WEB_SLIDER : null]}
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
        <View style={{ position: 'absolute', left: 0, right: 0, top: 10, height: 12, borderWidth: 2, borderColor: c.stroke, borderRadius: 999, backgroundColor: c.sand, overflow: 'hidden' }} pointerEvents="none">
          <View style={{ height: '100%', width: `${pos * 100}%`, backgroundColor: c.primary }} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: `${pos * 100}%`, marginLeft: -13, width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFD84D', borderWidth: 2, borderColor: '#1B1A2E' }} />
        {spec.ticks.map((t) => (
          <View key={t.value} pointerEvents="none" style={{ position: 'absolute', top: 28, left: `${toPos(t.value, spec) * 100}%`, alignItems: 'center', width: 50, marginLeft: -25 }}>
            <View style={{ width: 2, height: 6, backgroundColor: c.stroke }} />
            <T v="small" style={{ fontSize: 10, fontFamily: font.bodyBold }}>{t.label}</T>
          </View>
        ))}
      </View>
    </View>
  );
}
