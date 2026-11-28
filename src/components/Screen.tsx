import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MAX_CONTENT, useLayout } from '../lib/layout';
import { useTheme } from '../theme/tokens';
import { Breadcrumb, useSubPage, type Parent } from './nav';
import { Row, T } from './ui';

/** Écran standard : fond papier, marges 20, défilement, tirer pour rafraîchir. */
export function Screen({ children, title, kicker, back, parents, onBack, backLabel, navTitle, right, onRefresh, refreshing = false, narrow }: {
  children: ReactNode; title?: string; kicker?: string; back?: boolean; right?: ReactNode;
  /** Pages parentes entre l'onglet et cette page, pour le fil d'Ariane. */ parents?: Parent[];
  /** Sous-page interne à un onglet : action du lien de retour. */ onBack?: () => void; backLabel?: string;
  /** Nom de la sous-page dans le menu, si différent du titre. */ navTitle?: string;
  onRefresh?: () => void; refreshing?: boolean; narrow?: boolean;
}) {
  const { c } = useTheme();
  const { wide } = useLayout();
  const hasBack = back || !!onBack;
  useSubPage(hasBack ? navTitle ?? title : undefined, onBack);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: wide ? 32 : 20, paddingBottom: 48, gap: 16, width: '100%', maxWidth: narrow ? 560 : MAX_CONTENT, alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.text3} /> : undefined}
      >
        {hasBack ? <Breadcrumb parents={parents} onBack={onBack} backLabel={backLabel} /> : null}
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
