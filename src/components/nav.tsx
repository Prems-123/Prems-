// Onglets partagés : barre du bas (mobile) et barre latérale (ordinateur).
import { router, useFocusEffect, usePathname, useRootNavigationState, useRoute } from 'expo-router';
import { Fragment, createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { SIDEBAR } from '../lib/layout';
import { supabase } from '../lib/supabase';
import { font, useTheme } from '../theme/tokens';
import { Icon, type IconName } from './icons';
import { Avatar, Row, T } from './ui';

export const TABS: { name: string; href: '/' | '/pronos' | '/ligues' | '/regles' | '/profil'; title: string; icon: IconName }[] = [
  { name: 'index', href: '/', title: 'Sorties', icon: 'sorties' },
  { name: 'pronos', href: '/pronos', title: 'Mes pronos', icon: 'pronos' },
  { name: 'ligues', href: '/ligues', title: 'Ligues', icon: 'ligues' },
  { name: 'regles', href: '/regles', title: 'Règles', icon: 'regles' },
  { name: 'profil', href: '/profil', title: 'Profil', icon: 'profil' },
];

function activeTab(path: string): string {
  if (path.startsWith('/ligue') || path.startsWith('/comparer') || path.startsWith('/rejoindre')) return 'ligues';
  if (path.startsWith('/pronos')) return 'pronos';
  if (path.startsWith('/regles')) return 'regles';
  if (path.startsWith('/profil') || path.startsWith('/moderation')) return 'profil';
  return 'index';
}

// ─── Sous-page affichée dans le menu ──────────────────────────────────────
// Un écran secondaire (bouton retour) déclare son titre pendant qu'il est
// affiché ; la barre latérale l'affiche sous l'onglet actif.
type SubPage = { id: number; title: string } | null;
type Titles = Record<string, string>;
const SubPageCtx = createContext<{
  sub: SubPage; set: (s: SubPage | ((prev: SubPage) => SubPage)) => void;
  titles: Titles; setTitles: (f: (prev: Titles) => Titles) => void;
}>({ sub: null, set: () => {}, titles: {}, setTitles: () => {} });

export function SubPageProvider({ children }: { children: ReactNode }) {
  const [sub, set] = useState<SubPage>(null);
  const [titles, setTitles] = useState<Titles>({});
  return <SubPageCtx.Provider value={{ sub, set, titles, setTitles }}>{children}</SubPageCtx.Provider>;
}

let nextId = 1;
export function useSubPage(title: string | undefined) {
  const { set, setTitles } = useContext(SubPageCtx);
  const id = useRef(nextId++).current;
  const key = useRoute().key;
  // Titre gardé tant que l'écran est dans l'historique : il sert au fil d'Ariane des pages suivantes.
  useEffect(() => {
    if (!title) return;
    setTitles((t) => ({ ...t, [key]: title }));
    return () => setTitles((t) => { const n = { ...t }; delete n[key]; return n; });
  }, [key, title, setTitles]);
  useFocusEffect(
    useCallback(() => {
      if (!title) return;
      set({ id, title });
      // Ne retire que sa propre entrée : l'écran suivant a pu déjà déclarer la sienne.
      return () => set((prev) => (prev?.id === id ? null : prev));
    }, [title, id, set]),
  );
}

// ─── Fil d'Ariane ─────────────────────────────────────────────────────────
type NavState = { key: string; index: number; routes: { key: string; name: string; state?: NavState }[] };

/** Pile de navigation qui contient la route `key`, et sa position dedans. */
function findStack(state: NavState | undefined, key: string): { routes: NavState['routes']; at: number } | null {
  if (!state?.routes) return null;
  const at = state.routes.findIndex((r) => r.key === key);
  if (at >= 0) return { routes: state.routes, at };
  for (const r of state.routes) {
    const found = findStack(r.state, key);
    if (found) return found;
  }
  return null;
}

type Crumb = { label: string; onPress: () => void };

/** Pages précédentes jusqu'à l'onglet d'origine : « Ligues › Les amis › ». */
export function Breadcrumb({ onBack, backLabel }: { onBack?: () => void; backLabel?: string }) {
  const { c } = useTheme();
  const { titles } = useContext(SubPageCtx);
  const key = useRoute().key;
  const root = useRootNavigationState() as unknown as NavState | undefined;
  const path = usePathname();

  let crumbs: Crumb[] = [];
  if (onBack) {
    // Sous-page interne à un onglet (ex. création de ligue).
    crumbs = [{ label: backLabel ?? 'Retour', onPress: onBack }];
  } else {
    const stack = findStack(root, key);
    if (stack) {
      const { routes, at } = stack;
      crumbs = routes.slice(0, at).map((r, j) => ({
        label: r.name === '(tabs)'
          ? TABS.find((t) => t.name === r.state?.routes[r.state.index]?.name)?.title ?? TABS.find((t) => t.name === activeTab(path))!.title
          : titles[r.key] ?? '…',
        onPress: () => router.dismiss(at - j),
      }));
      // Page ouverte directement par un lien : on rattache quand même son onglet.
      if (routes[0]?.name !== '(tabs)') {
        const tab = TABS.find((t) => t.name === activeTab(path))!;
        crumbs.unshift({ label: tab.title, onPress: () => router.replace(tab.href) });
      }
    }
  }
  if (!crumbs.length) return null;

  return (
    <View role="navigation" aria-label="Fil d'Ariane" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: 44, marginBottom: -8, columnGap: 6 }}>
      {crumbs.map((cr, i) => (
        <Fragment key={i}>
          {i > 0 ? <T v="label" color={c.text3}>›</T> : null}
          <Pressable onPress={cr.onPress} hitSlop={8} role="link" style={{ maxWidth: 220 }}>
            {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
              <T v="label" color={c.accent} numberOfLines={1} style={{ fontSize: 16, opacity: pressed ? 0.6 : 1, textDecorationLine: hovered ? 'underline' : 'none' }}>{cr.label}</T>
            )}
          </Pressable>
        </Fragment>
      ))}
    </View>
  );
}

export function Sidebar() {
  const { c } = useTheme();
  const { profile } = useAuth();
  const { sub } = useContext(SubPageCtx);
  const active = activeTab(usePathname());
  const [menu, setMenu] = useState(false);
  return (
    <View role="navigation" style={{ width: SIDEBAR, paddingHorizontal: 20, paddingVertical: 28, gap: 32, borderRightWidth: 1, borderColor: c.line, backgroundColor: c.bg }}>
      <T v="h1" style={{ fontSize: 28, lineHeight: 34 }}>Prems</T>
      <View style={{ gap: 2, flex: 1 }}>
        {TABS.map((t) => {
          const on = t.name === active;
          const child = on && sub ? sub.title : null;
          return (
            <View key={t.name} style={{ gap: 2 }}>
              <Pressable role="link" aria-current={on && !child ? 'page' : undefined} onPress={() => router.navigate(t.href)}>
                {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
                  <Row gap={12} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: (on && !child) || pressed || hovered ? c.sand : 'transparent' }}>
                    <Icon name={t.icon} size={20} color={on ? c.accent : c.text3} stroke={1.7} />
                    <T v="label" color={on ? c.accent : c.text2} style={{ fontFamily: on ? font.semi : font.medium }}>{t.title}</T>
                  </Row>
                )}
              </Pressable>
              {child ? (
                <View aria-current="page" style={{ minHeight: 36, marginLeft: 22, paddingLeft: 20, borderLeftWidth: 1.5, borderColor: c.accent, justifyContent: 'center' }}>
                  <View style={{ backgroundColor: c.sand, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 }}>
                    <T v="label" color={c.accent} numberOfLines={1} style={{ fontFamily: font.semi, fontSize: 14 }}>{child}</T>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      {profile ? (
        <>
          <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Menu du compte" aria-haspopup="menu">
            {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
              <Row gap={10} style={{ marginHorizontal: -8, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10, backgroundColor: pressed || hovered || menu ? c.sand : 'transparent' }}>
                <Avatar pseudo={profile.pseudo} me size={32} />
                <T v="label" numberOfLines={1} style={{ flex: 1 }}>{profile.pseudo}</T>
                <Icon name="suivant" size={16} color={c.text3} />
              </Row>
            )}
          </Pressable>
          <Modal transparent visible={menu} animationType="fade" onRequestClose={() => setMenu(false)}>
            <Pressable style={{ flex: 1 }} onPress={() => setMenu(false)} accessibilityLabel="Fermer le menu">
              <View role="menu" style={{ position: 'absolute', left: 12, bottom: 76, width: SIDEBAR - 24, backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.line, padding: 6, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }}>
                <Pressable role="menuitem" onPress={() => { setMenu(false); supabase.auth.signOut(); }}>
                  {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
                    <View style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 8, backgroundColor: pressed || hovered ? c.sand : 'transparent' }}>
                      <T v="label" color={c.error}>Se déconnecter</T>
                    </View>
                  )}
                </Pressable>
              </View>
            </Pressable>
          </Modal>
        </>
      ) : null}
    </View>
  );
}
