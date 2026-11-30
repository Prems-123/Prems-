// Primitives du design system Face B « Épure » : texte, cartes, boutons,
// étiquettes, champs, avatars. Cartes blanches sans contour sur fond gris,
// hiérarchie par la graisse et la taille (Inter), accent bleu.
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
  display: { fontFamily: font.bold, fontSize: 40, lineHeight: 46, letterSpacing: -0.8 },
  h1: { fontFamily: font.bold, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  h2: { fontFamily: font.semi, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  h3: { fontFamily: font.semi, fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: font.medium, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: font.semi, fontSize: 13, lineHeight: 17 },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18 },
  num: { fontFamily: font.medium, fontSize: 18, fontVariant: ['tabular-nums'] },
};

export function T({ v = 'body', color, style, ...rest }: TextProps & { v?: Variant; color?: keyof Palette | string }) {
  const { c } = useTheme();
  const defaultColor = v === 'body' ? c.text2 : v === 'caption' || v === 'small' ? c.text3 : c.text;
  const resolved = color ? ((c as Record<string, string>)[color] ?? color) : defaultColor;
  return <Text {...rest} style={[variants[v], { color: resolved }, style]} />;
}

/** Chiffre tabulaire : semi-gras pour les petits, gras serré pour les grands (≥ 28). */
export function Num({ size = 18, color, style, children }: {
  size?: number; color?: string; style?: StyleProp<TextStyle>; children: ReactNode;
}) {
  const { c } = useTheme();
  const big = size >= 28;
  return (
    <Text style={[
      { fontFamily: big ? font.bold : font.semi, fontSize: size, letterSpacing: big ? -size / 40 : 0, fontVariant: ['tabular-nums'] },
      { color: color ?? c.text }, style,
    ]}>
      {children}
    </Text>
  );
}

// ─── Cartes ───────────────────────────────────────────────────────────────
/** Carte blanche sur papier, sans contour. `outline` : simple filet, fond transparent. */
export function Card({ children, style, bg, radius: r = radius.card, outline, dashed, padding = 16 }: {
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
          <T v="label" color={c.primary} style={{ fontSize: small ? 14 : 15, opacity: pressed ? 0.6 : 1 }}>{label}</T>
        )}
      </Pressable>
    );
  }
  const isDisabled = disabled || loading;
  const filled = kind === 'primary';
  const fg = isDisabled ? c.disabledText : filled ? c.onPrimary : kind === 'danger' ? c.error : c.primary;
  return (
    <Pressable onPress={onPress} disabled={isDisabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!isDisabled }} style={style}>
      {({ pressed }) => (
        <View style={{
          height: small ? 40 : 52, paddingHorizontal: small ? 16 : 22, borderRadius: small ? radius.field : radius.button,
          backgroundColor: isDisabled ? c.disabledBg : filled ? c.primary : c.surface,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          opacity: pressed ? 0.75 : 1,
        }}>
          {loading ? <ActivityIndicator color={fg} /> : icon}
          <T v="label" color={fg} style={{ fontFamily: font.semi, fontSize: small ? 14 : 17 }}>{label}</T>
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

/** Lien texte (accent). */
export function TextLink({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return (
    <Text onPress={onPress} accessibilityRole="link" suppressHighlighting
      style={[{ fontFamily: font.medium, fontSize: 14, color: c.accent }, style]}>
      {label}
    </Text>
  );
}

// ─── Étiquette d'état ─────────────────────────────────────────────────────
/** Petite pastille grise, avec un point ou une icône en option. */
export function Tag({ label, color, dot, icon, style }: {
  label: string; color?: string; dot?: string; icon?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: c.sand, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }, style]}>
      {dot ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot }} /> : null}
      {icon}
      <Text style={{ fontFamily: font.medium, fontSize: 12, color: color ?? c.text3 }}>{label}</Text>
    </View>
  );
}

// ─── Champ texte ──────────────────────────────────────────────────────────
export function Field({ label, error, hint, style, ...rest }: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 8 }, style as StyleProp<ViewStyle>]}>
      <T v="label" style={{ fontSize: 13 }}>{label}</T>
      <TextInput
        placeholderTextColor={c.text3}
        {...rest}
        onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
        style={{
          height: 48, borderWidth: 1, borderRadius: radius.field, paddingHorizontal: 16,
          fontFamily: font.body, fontSize: 16, color: c.text,
          borderColor: error ? c.error : focus ? c.primary : 'transparent',
          backgroundColor: c.sand,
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
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: me ? c.primary : c.line, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.semi, fontSize: size * 0.32, color: me ? c.onPrimary : c.text2 }}>{me ? 'Toi' : initials(pseudo)}</Text>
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

/** Titre de section, mention discrète à droite. */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12, paddingHorizontal: 4, flexWrap: 'wrap' }}>
      <T v="h2">{children}</T>
      {typeof right === 'string' ? <T v="small">{right}</T> : right}
    </Row>
  );
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'warning' | 'error' | 'success'; children: ReactNode }) {
  const { c } = useTheme();
  const map = { info: [c.infoBg, c.info], warning: [c.warningBg, c.warning], error: [c.errorBg, c.error], success: [c.successBg, c.success] } as const;
  return (
    <View style={{ backgroundColor: map[kind][0], borderRadius: radius.field, paddingHorizontal: 16, paddingVertical: 12 }}>
      <T v="small" style={{ color: c.text, fontSize: 13, lineHeight: 19 }}>{children}</T>
    </View>
  );
}

export function Loading() {
  const { c } = useTheme();
  return <View style={{ padding: 48, alignItems: 'center' }}><ActivityIndicator color={c.text3} /></View>;
}
