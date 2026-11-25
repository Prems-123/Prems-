// Primitives du design system Face B « Édito » : texte, cartes, boutons,
// étiquettes, champs, avatars. Pas de contour épais ni d'ombre portée :
// la hiérarchie vient de la typo (sérif italique / Inter) et des filets.
import { Children, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { font, radius, useTheme, type Palette } from '../theme/tokens';
import { initials } from '../lib/format';
import { useLayout } from '../lib/layout';

// ─── Texte ────────────────────────────────────────────────────────────────
type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'label' | 'caption' | 'small' | 'num';

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: font.display, fontSize: 48, lineHeight: 52, letterSpacing: -0.5 },
  h1: { fontFamily: font.display, fontSize: 36, lineHeight: 40, letterSpacing: -0.3 },
  h2: { fontFamily: font.display, fontSize: 26, lineHeight: 30 },
  h3: { fontFamily: font.medium, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: font.medium, fontSize: 14, lineHeight: 18 },
  caption: { fontFamily: font.medium, fontSize: 11, lineHeight: 14, letterSpacing: 1.4, textTransform: 'uppercase' },
  small: { fontFamily: font.body, fontSize: 12, lineHeight: 17 },
  num: { fontFamily: font.medium, fontSize: 18, fontVariant: ['tabular-nums'] },
};

export function T({ v = 'body', color, style, ...rest }: TextProps & { v?: Variant; color?: keyof Palette | string }) {
  const { c } = useTheme();
  const defaultColor = v === 'body' ? c.text2 : v === 'caption' || v === 'small' ? c.text3 : c.text;
  const resolved = color ? ((c as Record<string, string>)[color] ?? color) : defaultColor;
  return <Text {...rest} style={[variants[v], { color: resolved }, style]} />;
}

/** Chiffre : Inter tabulaire pour les petits, sérif italique pour les grands (≥ 28). */
export function Num({ size = 18, color, serif, style, children }: {
  size?: number; color?: string; serif?: boolean; style?: StyleProp<TextStyle>; children: ReactNode;
}) {
  const { c } = useTheme();
  const display = serif ?? size >= 28;
  return (
    <Text style={[
      display
        ? { fontFamily: font.display, fontSize: size * 1.15, lineHeight: size * 1.25, letterSpacing: size > 40 ? -1 : -0.3 }
        : { fontFamily: font.medium, fontSize: size, fontVariant: ['tabular-nums'] },
      { color: color ?? c.text }, style,
    ]}>
      {children}
    </Text>
  );
}

// ─── Cartes ───────────────────────────────────────────────────────────────
/** Carte blanche sur papier, sans contour. `outline` : simple filet, fond transparent. */
export function Card({ children, style, bg, radius: r = radius.card, outline, dashed, padding = 14 }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; bg?: string; radius?: number; outline?: boolean; dashed?: boolean; padding?: number;
}) {
  const { c } = useTheme();
  const bordered = outline || dashed;
  return (
    <View style={[{
      backgroundColor: bg ?? (bordered ? 'transparent' : c.surface), borderRadius: r, padding,
      borderWidth: bordered ? 1 : 0, borderColor: c.line, borderStyle: dashed ? 'dashed' : 'solid',
      overflow: padding === 0 ? 'hidden' : 'visible',
    }, style]}>
      {children}
    </View>
  );
}

/** Filet horizontal. */
export function Divider({ strong, inset = 0, style }: { strong?: boolean; inset?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[{ height: 1, marginLeft: inset, backgroundColor: strong ? c.text : c.line }, style]} />;
}

// ─── Boutons ──────────────────────────────────────────────────────────────
type BtnKind = 'primary' | 'secondary' | 'tertiary' | 'danger';

export function Button({
  label, onPress, kind = 'primary', disabled, loading, small, icon, style,
}: {
  label: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; loading?: boolean; small?: boolean;
  icon?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  if (kind === 'tertiary') {
    return (
      <Pressable onPress={onPress} disabled={disabled} hitSlop={8} accessibilityRole="button" style={[{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }, style]}>
        {({ pressed }) => (
          <T v="label" color={c.text2} style={{ textDecorationLine: 'underline', fontSize: small ? 13 : 14, opacity: pressed ? 0.6 : 1 }}>{label}</T>
        )}
      </Pressable>
    );
  }
  const isDisabled = disabled || loading;
  const filled = kind === 'primary';
  const fg = isDisabled ? c.disabledText : filled ? c.onPrimary : kind === 'danger' ? c.error : c.text;
  return (
    <Pressable onPress={onPress} disabled={isDisabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!isDisabled }} style={style}>
      {({ pressed }) => (
        <View style={{
          height: small ? 40 : 50, paddingHorizontal: small ? 16 : 22, borderRadius: radius.pill,
          backgroundColor: isDisabled && filled ? c.disabledBg : filled ? c.primary : 'transparent',
          borderWidth: filled ? 0 : 1, borderColor: kind === 'danger' ? c.error : c.line,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          opacity: pressed ? 0.75 : 1,
        }}>
          {loading ? <ActivityIndicator color={fg} /> : icon}
          <T v="label" color={fg} style={{ fontSize: small ? 13 : 15 }}>{label}</T>
        </View>
      )}
    </Pressable>
  );
}

/** Bouton carré discret (icône, − / +). */
export function IconButton({ children, onPress, onLongPress, onPressOut, size = 44, label }: {
  children: ReactNode; onPress?: () => void; onLongPress?: () => void; onPressOut?: () => void; size?: number; label: string;
}) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} onPressOut={onPressOut} delayLongPress={350} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => (
        <View style={{ width: size, height: size, borderRadius: radius.field, backgroundColor: pressed ? c.sand : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </View>
      )}
    </Pressable>
  );
}

/** Lien texte souligné (accent). */
export function TextLink({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return (
    <Text onPress={onPress} accessibilityRole="link" suppressHighlighting
      style={[{ fontFamily: font.medium, fontSize: 13, color: c.accent, textDecorationLine: 'underline' }, style]}>
      {label}
    </Text>
  );
}

// ─── Étiquette d'état ─────────────────────────────────────────────────────
/** Petite capitale espacée, précédée d'un point ou d'une icône. */
export function Tag({ label, color, dot, icon, style }: {
  label: string; color?: string; dot?: string; icon?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }, style]}>
      {dot ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot }} /> : null}
      {icon}
      <Text style={{ fontFamily: font.medium, fontSize: 10.5, letterSpacing: 1.2, textTransform: 'uppercase', color: color ?? c.text3 }}>{label}</Text>
    </View>
  );
}

// ─── Champ texte ──────────────────────────────────────────────────────────
export function Field({ label, error, hint, style, ...rest }: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style as StyleProp<ViewStyle>]}>
      <T v="label" style={{ fontSize: 13 }}>{label}</T>
      <TextInput
        placeholderTextColor={c.text3}
        {...rest}
        onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
        style={{
          height: 48, borderWidth: 1, borderRadius: radius.field, paddingHorizontal: 14,
          fontFamily: font.body, fontSize: 16, color: c.text,
          borderColor: error ? c.error : focus ? c.text : c.line,
          backgroundColor: c.surface,
          outlineWidth: 0,
        }}
      />
      {error ? <T v="small" color={c.error}>{error}</T> : hint ? <T v="small">{hint}</T> : null}
    </View>
  );
}

// ─── Avatar initiales ─────────────────────────────────────────────────────
export function Avatar({ pseudo, me, size = 36 }: { pseudo: string; me?: boolean; size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: me ? c.text : c.sand, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.medium, fontSize: size * 0.32, color: me ? c.bg : c.text2 }}>{me ? 'Toi' : initials(pseudo)}</Text>
    </View>
  );
}

// ─── Divers ───────────────────────────────────────────────────────────────
export function Row({ children, gap = 8, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

/** Grille responsive : une colonne sur mobile, deux sur écran large. */
export function Grid({ children, gap = 12 }: { children: ReactNode; gap?: number }) {
  const { columns } = useLayout();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: gap }}>
      {Children.map(children, (child) => <View style={{ width: columns === 2 ? '49%' : '100%', minWidth: 0 }}>{child}</View>)}
    </View>
  );
}

/** Titre de section : sérif italique, mention discrète à droite. */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12, flexWrap: 'wrap' }}>
      <T v="h2">{children}</T>
      {typeof right === 'string' ? <T v="small">{right}</T> : right}
    </Row>
  );
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'warning' | 'error' | 'success'; children: ReactNode }) {
  const { c } = useTheme();
  const map = { info: [c.infoBg, c.info], warning: [c.warningBg, c.warning], error: [c.errorBg, c.error], success: [c.successBg, c.success] } as const;
  return (
    <View style={{ backgroundColor: map[kind][0], borderRadius: radius.field, paddingHorizontal: 14, paddingVertical: 12 }}>
      <T v="small" style={{ color: c.text, fontSize: 13, lineHeight: 19 }}>{children}</T>
    </View>
  );
}

export function Loading() {
  const { c } = useTheme();
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={c.text3} /></View>;
}
