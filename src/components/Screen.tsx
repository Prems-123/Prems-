import { router } from 'expo-router';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MAX_CONTENT, useLayout } from '../lib/layout';
import { useTheme } from '../theme/tokens';
import { Icon } from './icons';
import { Row, T } from './ui';

/** Écran standard : fond crème, marges 20, défilement, tirer pour rafraîchir. */
export function Screen({ children, title, kicker, back, right, onRefresh, refreshing = false, narrow }: {
  children: ReactNode; title?: string; kicker?: string; back?: boolean; right?: ReactNode;
  onRefresh?: () => void; refreshing?: boolean; narrow?: boolean;
}) {
  const { c } = useTheme();
  const { wide } = useLayout();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: wide ? 32 : 20, paddingBottom: 48, gap: 16, width: '100%', maxWidth: narrow ? 560 : MAX_CONTENT, alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} /> : undefined}
      >
        {(title || back) && (
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Row gap={10} style={{ flex: 1 }}>
              {back && (
                <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} accessibilityLabel="Retour"
                  style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: c.stroke, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="retour" size={20} color={c.text} />
                </Pressable>
              )}
              <View style={{ flex: 1 }}>
                {kicker ? <T v="caption">{kicker}</T> : null}
                {title ? <T v="h1" numberOfLines={2}>{title}</T> : null}
              </View>
            </Row>
            {right}
          </Row>
        )}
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
  const style =
    toast?.kind === 'err' ? { bg: '#FDE3DC', fg: '#1B1A2E', border: '#B83A1F', shadow: '#B83A1F' }
    : toast?.kind === 'info' ? { bg: '#FFD84D', fg: '#1B1A2E', border: '#1B1A2E', shadow: '#1B1A2E' }
    : { bg: '#1B1A2E', fg: '#FFFDF7', border: '#1B1A2E', shadow: '#5B3DF5' };
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: 110, alignItems: 'center' }}>
          <View style={{ paddingRight: 3, paddingBottom: 3 }}>
            <View style={{ position: 'absolute', left: 3, top: 3, right: 0, bottom: 0, borderRadius: 14, backgroundColor: style.shadow }} />
            <View accessibilityLiveRegion="polite" style={{ backgroundColor: style.bg, borderWidth: 2, borderColor: style.border, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12 }}>
              <T v="label" color={style.fg}>{toast.msg}</T>
            </View>
          </View>
        </View>
      )}
    </ToastCtx.Provider>
  );
}
