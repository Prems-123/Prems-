import { router } from 'expo-router';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MAX_CONTENT, useLayout } from '../lib/layout';
import { useTheme } from '../theme/tokens';
import { Icon } from './icons';
import { useSubPage } from './nav';
import { Row, T } from './ui';

/** Écran standard : fond papier, marges 20, défilement, tirer pour rafraîchir. */
export function Screen({ children, title, kicker, back, onBack, navTitle, right, onRefresh, refreshing = false, narrow }: {
  children: ReactNode; title?: string; kicker?: string; back?: boolean; right?: ReactNode;
  /** Retour personnalisé (sinon : page précédente). */ onBack?: () => void;
  /** Nom de la sous-page dans le menu, si différent du titre. */ navTitle?: string;
  onRefresh?: () => void; refreshing?: boolean; narrow?: boolean;
}) {
  const { c } = useTheme();
  const { wide } = useLayout();
  const hasBack = back || !!onBack;
  useSubPage(hasBack ? navTitle ?? title : undefined);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: wide ? 32 : 20, paddingBottom: 48, gap: 16, width: '100%', maxWidth: narrow ? 560 : MAX_CONTENT, alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.text3} /> : undefined}
      >
        {hasBack && (
          <Pressable onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retour"
            style={{ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -6 }}>
            {({ pressed }) => (
              <>
                <Icon name="retour" size={22} color={c.accent} stroke={2} />
                <T v="label" color={c.accent} style={{ fontSize: 17, opacity: pressed ? 0.6 : 1 }}>Retour</T>
              </>
            )}
          </Pressable>
        )}
        {title ? (
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View style={{ flex: 1, gap: 2 }}>
              {kicker ? <T v="caption">{kicker}</T> : null}
              <T v="h1" numberOfLines={2}>{title}</T>
            </View>
            {right}
          </Row>
        ) : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Toasts ───────────────────────────────────────────────────────────────
type ToastKind = 'ok' | 'err' | 'info';
const ToastCtx = createContext<(msg: string, kind?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; kind: ToastKind } | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((msg: string, kind: ToastKind = 'ok') => {
    if (t.current) clearTimeout(t.current);
    setToast({ msg, kind });
    t.current = setTimeout(() => setToast(null), 2800);
  }, []);
  const { c } = useTheme();
  const style =
    toast?.kind === 'err' ? { bg: c.errorBg, fg: c.error }
    : toast?.kind === 'info' ? { bg: c.surface, fg: c.text }
    : { bg: c.text, fg: c.bg };
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: 110, alignItems: 'center' }}>
          <View accessibilityLiveRegion="polite" style={{ backgroundColor: style.bg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, boxShadow: '0px 8px 24px rgba(22,21,20,0.18)' }}>
            <T v="label" color={style.fg}>{toast.msg}</T>
          </View>
        </View>
      )}
    </ToastCtx.Provider>
  );
}
