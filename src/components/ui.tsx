// Primitives du design system Face B : texte, carte à ombre franche, boutons,
// stickers, champs, avatars.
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
  display: { fontFamily: font.display, fontSize: 36, lineHeight: 38, letterSpacing: -0.7 },
  h1: { fontFamily: font.title, fontSize: 26, lineHeight: 30, letterSpacing: -0.3 },
  h2: { fontFamily: font.title, fontSize: 18, lineHeight: 22 },
  h3: { fontFamily: font.title, fontSize: 14, lineHeight: 18 },
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: font.bodyHeavy, fontSize: 14, lineHeight: 18 },
  caption: { fontFamily: font.bodyBold, fontSize: 11, lineHeight: 14, letterSpacing: 0.9, textTransform: 'uppercase' },
  small: { fontFamily: font.bodySemi, fontSize: 12, lineHeight: 16 },
  num: { fontFamily: font.bodyHeavy, fontSize: 18, fontVariant: ['tabular-nums'] },
};

export function T({ v = 'body', color, style, ...rest }: TextProps & { v?: Variant; color?: keyof Palette | string }) {
  const { c } = useTheme();
  const defaultColor = v === 'body' ? c.text2 : v === 'caption' || v === 'small' ? c.text3 : c.text;
  const resolved = color ? ((c as Record<string, string>)[color] ?? color) : defaultColor;
  return <Text {...rest} style={[variants[v], { color: resolved }, style]} />;
}

/** Grand chiffre tabulaire (Manrope 800). */
export function Num({ size = 18, color, style, children }: { size?: number; color?: string; style?: StyleProp<TextStyle>; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <Text style={[{ fontFamily: font.bodyHeavy, fontSize: size, letterSpacing: size > 30 ? -0.6 : 0, color: color ?? c.text, fontVariant: ['tabular-nums'] }, style]}>
      {children}
    </Text>
  );
}

// ─── Carte à ombre franche (décalée, sans flou) ──────────────────────────
export function Card({
  children, style, shadow = 4, shadowColor, bg, radius: r = radius.card, dashed, padding = 12,
}: {
  children: ReactNode; style?: StyleProp<ViewStyle>; shadow?: number; shadowColor?: string; bg?: string;
  radius?: number; dashed?: boolean; padding?: number;
}) {
  const { c } = useTheme();
  return (
    <View style={[{ paddingRight: shadow, paddingBottom: shadow }, style]}>
      {shadow > 0 && (
        <View style={{ position: 'absolute', left: shadow, top: shadow, right: 0, bottom: 0, borderRadius: r, backgroundColor: shadowColor ?? c.shadow }} />
      )}
      <View
        style={{
          backgroundColor: bg ?? c.surface, borderRadius: r, borderWidth: 2,
          borderColor: dashed ? c.text3 : c.stroke, borderStyle: dashed ? 'dashed' : 'solid', padding,
          overflow: padding === 0 ? 'hidden' : 'visible',
        }}
      >
        {children}
      </View>
    </View>
  );
}

// ─── Boutons (« clac » : l'ombre disparaît, l'élément descend) ────────────
type BtnKind = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'sun' | 'dark';

export function Button({
  label, onPress, kind = 'primary', disabled, loading, small, icon, style,
}: {
  label: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; loading?: boolean; small?: boolean;
  icon?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const h = small ? 40 : 52;
  const off = small ? 2 : 3;
  const colors: Record<BtnKind, { bg: string; fg: string }> = {
    primary: { bg: c.primary, fg: c.onPrimary },
    secondary: { bg: c.surface, fg: c.text },
    tertiary: { bg: 'transparent', fg: c.primary },
    danger: { bg: c.coral, fg: '#1B1A2E' },
    sun: { bg: c.sun, fg: '#1B1A2E' },
    dark: { bg: c.navy, fg: '#FFFDF7' },
  };
  const k = colors[kind];
  if (kind === 'tertiary') {
    return (
      <Pressable onPress={onPress} disabled={disabled} hitSlop={8} style={[{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }, style]}>
        <T v="label" color={c.primary} style={{ textDecorationLine: 'underline', fontSize: small ? 13 : 15 }}>{label}</T>
      </Pressable>
    );
  }
  const isDisabled = disabled || loading;
  return (
    <Pressable onPress={onPress} disabled={isDisabled} accessibilityRole="button" accessibilityLabel={label} style={style}>
      {({ pressed }) => (
        <View style={{ paddingRight: off, paddingBottom: off }}>
          {!isDisabled && !pressed && (
            <View style={{ position: 'absolute', left: off, top: off, right: 0, bottom: 0, borderRadius: 999, backgroundColor: c.shadow }} />
          )}
          <View
            style={{
              height: h, paddingHorizontal: small ? 16 : 22, borderRadius: 999, borderWidth: 2,
              borderColor: isDisabled ? c.disabledStroke : c.stroke, backgroundColor: isDisabled ? c.disabledBg : k.bg,
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
              transform: pressed ? [{ translateX: off }, { translateY: off }] : [],
            }}
          >
            {loading ? <ActivityIndicator color={k.fg} /> : icon}
            <T v="label" color={isDisabled ? c.disabledText : k.fg} style={{ fontSize: small ? 13 : 15 }}>{label}</T>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** Bouton carré (icône), ex. + / −. */
export function IconButton({ children, onPress, onLongPress, onPressOut, bg, size = 48, label }: {
  children: ReactNode; onPress?: () => void; onLongPress?: () => void; onPressOut?: () => void; bg?: string; size?: number; label: string;
}) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} onPressOut={onPressOut} delayLongPress={350} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => (
        <View style={{
          width: size, height: size, borderRadius: 10, borderWidth: 2, borderColor: c.stroke, backgroundColor: bg ?? c.surface,
          alignItems: 'center', justifyContent: 'center', transform: pressed ? [{ translateX: 1 }, { translateY: 1 }] : [],
        }}>
          {children}
        </View>
      )}
    </Pressable>
  );
}

// ─── Stickers ─────────────────────────────────────────────────────────────
export function Sticker({ label, bg, fg, rotate = 0, dashed, icon, style }: {
  label: string; bg: string; fg?: string; rotate?: number; dashed?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const { c, isDark } = useTheme();
  return (
    <View style={[{
      flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
      backgroundColor: bg, borderWidth: 2, borderColor: dashed ? c.text3 : isDark ? '#07061A' : '#1B1A2E', borderStyle: dashed ? 'dashed' : 'solid',
      borderRadius: radius.sticker, paddingHorizontal: 8, paddingVertical: 3, transform: [{ rotate: `${rotate}deg` }],
    }, style]}>
      {icon}
      <Text style={{ fontFamily: font.bodyHeavy, fontSize: 11, color: fg ?? '#1B1A2E' }}>{label}</Text>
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
          height: 52, borderWidth: 2, borderRadius: radius.field, paddingHorizontal: 14,
          fontFamily: font.bodySemi, fontSize: 16, color: c.text,
          borderColor: error ? c.error : focus ? c.primary : c.stroke,
          backgroundColor: error ? c.errorBg : c.surface,
          outlineWidth: 0,
          boxShadow: focus && !error ? `0px 0px 0px 4px ${c.lavender}` : undefined,
        }}
      />
      {error ? <T v="small" color={c.error} style={{ fontFamily: font.bodyBold }}>{error}</T> : hint ? <T v="small">{hint}</T> : null}
    </View>
  );
}

// ─── Avatar initiales ─────────────────────────────────────────────────────
const AVATAR_BG = ['#FFFFFF', '#FFD84D', '#B8F2D0', '#FFE3DB', '#E6E0FF'];

export function Avatar({ pseudo, me, size = 36 }: { pseudo: string; me?: boolean; size?: number }) {
  const { c } = useTheme();
  const bg = me ? c.primary : AVATAR_BG[[...pseudo].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR_BG.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: '#1B1A2E', backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.bodyHeavy, fontSize: size * 0.3, color: me ? '#fff' : '#1B1A2E' }}>{me ? 'TOI' : initials(pseudo)}</Text>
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

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
      <T v="caption">{children}</T>
      {right}
    </Row>
  );
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'warning' | 'error' | 'success'; children: ReactNode }) {
  const { c } = useTheme();
  const map = { info: [c.infoBg, c.info], warning: [c.warningBg, c.warning], error: [c.errorBg, c.error], success: [c.successBg, c.success] } as const;
  return (
    <View style={{ backgroundColor: map[kind][0], borderWidth: 2, borderColor: c.stroke, borderRadius: radius.field, padding: 12 }}>
      <T v="small" style={{ color: c.text, fontFamily: font.bodySemi, fontSize: 13, lineHeight: 18 }}>{children}</T>
    </View>
  );
}

export function Loading() {
  const { c } = useTheme();
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={c.primary} /></View>;
}
