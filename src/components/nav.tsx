// Onglets partagés : barre du bas (mobile) et barre latérale (ordinateur).
import { router, useFocusEffect, usePathname } from 'expo-router';
import { Fragment, createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { SIDEBAR, useLayout } from '../lib/layout';
import { supabase } from '../lib/supabase';
import { font, useTheme } from '../theme/tokens';
import { Icon, type IconName } from './icons';
import { LogoMark } from './Logo';
import { Avatar, Row, T } from './ui';

export const TABS: { name: string; href: '/' | '/pronos' | '/ligues' | '/badges' | '/faq' | '/profil'; title: string; icon: IconName }[] = [
  { name: 'index', href: '/', title: 'Sorties', icon: 'sorties' },
  { name: 'pronos', href: '/pronos', title: 'Mes pronos', icon: 'pronos' },
  { name: 'ligues', href: '/ligues', title: 'Ligues', icon: 'ligues' },
  { name: 'badges', href: '/badges', title: 'Badges', icon: 'badge' },
  { name: 'faq', href: '/faq', title: 'FAQ', icon: 'regles' },
  { name: 'profil', href: '/profil', title: 'Profil', icon: 'profil' },
];

function activeTab(path: string): string {
  if (path.startsWith('/ligue') || path.startsWith('/comparer') || path.startsWith('/rejoindre')) return 'ligues';
  if (path.startsWith('/pronos')) return 'pronos';
  if (path.startsWith('/badges')) return 'badges';
  if (path.startsWith('/faq') || path.startsWith('/regles')) return 'faq';
  if (path.startsWith('/profil') || path.startsWith('/moderation')) return 'profil';
  return 'index';
}

// ─── Sous-page affichée dans le menu ──────────────────────────────────────
// Un écran secondaire (bouton retour) déclare son titre pendant qu'il est
// affiché ; la barre latérale l'affiche sous l'onglet actif.
type SubPage = { id: number; title: string; onBack?: () => void } | null;
const SubPageCtx = createContext<{ sub: SubPage; set: (s: SubPage | ((prev: SubPage) => SubPage)) => void }>({ sub: null, set: () => {} });

export function SubPageProvider({ children }: { children: ReactNode }) {
  const [sub, set] = useState<SubPage>(null);
  return <SubPageCtx.Provider value={{ sub, set }}>{children}</SubPageCtx.Provider>;
}

let nextId = 1;
export function useSubPage(title: string | undefined, onBack?: () => void) {
  const { set } = useContext(SubPageCtx);
  const id = useRef(nextId++).current;
  useFocusEffect(
    useCallback(() => {
      if (!title) return;
      set({ id, title, onBack });
      // Ne retire que sa propre entrée : l'écran suivant a pu déjà déclarer la sienne.
      return () => set((prev) => (prev?.id === id ? null : prev));
    }, [title, id, set, onBack]),
  );
}

// ─── Fil d'Ariane ─────────────────────────────────────────────────────────
/** Ouvre un onglet en refermant les sous-pages empilées par-dessus. */
function goToTab(href: (typeof TABS)[number]['href']) {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href);
}

/** Page parente dans l'arborescence du site (entre l'onglet et la page affichée). */
export type Parent = { label: string; href: string };
type Crumb = { label: string; onPress: () => void };

/**
 * Place de la page dans l'arborescence : « Ligues › Test 1 › ».
 * L'onglet vient de l'adresse ; les pages intermédiaires sont déclarées par l'écran.
 * Ce n'est pas l'historique : on y voit où l'on est, pas d'où l'on vient.
 */
export function Breadcrumb({ parents = [], onBack, backLabel }: { parents?: Parent[]; onBack?: () => void; backLabel?: string }) {
  const { c } = useTheme();
  const tab = TABS.find((t) => t.name === activeTab(usePathname()))!;
  const crumbs: Crumb[] = onBack
    // Sous-page interne à un onglet (ex. création de ligue) : retour à l'accueil de l'onglet.
    ? [{ label: backLabel ?? tab.title, onPress: onBack }]
    : [
        { label: tab.title, onPress: () => goToTab(tab.href) },
        ...parents.map((p) => ({ label: p.label, onPress: () => router.dismissTo(p.href as never) })),
      ];
  // Un seul niveau sous l'onglet : la barre latérale suffit (sur mobile, on garde le retour).
  const { wide } = useLayout();
  if (!crumbs.length || (wide && crumbs.length < 2)) return null;

  return (
    <View role="navigation" aria-label="Fil d'Ariane" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: 44, marginBottom: -8, columnGap: 8 }}>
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
    <View role="navigation" style={{ width: SIDEBAR, paddingHorizontal: 20, paddingVertical: 32, gap: 32, borderRightWidth: 1, borderColor: c.line, backgroundColor: c.bg }}>
      <Row gap={0} style={{ marginLeft: -6 }}>
        <LogoMark size={36} />
        <T v="h1" style={{ fontSize: 28, lineHeight: 34 }}>Prems</T>
      </Row>
      <View style={{ gap: 2, flex: 1 }}>
        {TABS.map((t) => {
          const on = t.name === active;
          const child = on && sub ? sub.title : null;
          return (
            <View key={t.name} style={{ gap: 2 }}>
              <Pressable role="link" aria-current={on && !child ? 'page' : undefined} onPress={() => (on && sub?.onBack ? sub.onBack() : goToTab(t.href))}>
                {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
                  <Row gap={12} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: (on && !child) || pressed || hovered ? c.sand : 'transparent' }}>
                    <Icon name={t.icon} size={20} color={on ? c.accent : c.text3} stroke={1.7} />
                    <T v="label" color={on ? c.accent : c.text2} style={{ fontFamily: on ? font.semi : font.medium }}>{t.title}</T>
                  </Row>
                )}
              </Pressable>
              {child ? (
                <View aria-current="page" style={{ minHeight: 36, marginLeft: 22, paddingLeft: 20, borderLeftWidth: 1.5, borderColor: c.accent, justifyContent: 'center' }}>
                  <View style={{ backgroundColor: c.sand, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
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
              <Row gap={12} style={{ marginHorizontal: -8, paddingHorizontal: 8, paddingVertical: 8, borderRadius: 10, backgroundColor: pressed || hovered || menu ? c.sand : 'transparent' }}>
                <Avatar pseudo={profile.pseudo} me size={32} />
                <T v="label" numberOfLines={1} style={{ flex: 1 }}>{profile.pseudo}</T>
                <Icon name="suivant" size={16} color={c.text3} />
              </Row>
            )}
          </Pressable>
          <Modal transparent visible={menu} animationType="fade" onRequestClose={() => setMenu(false)}>
            <Pressable style={{ flex: 1 }} onPress={() => setMenu(false)} accessibilityLabel="Fermer le menu">
              <View role="menu" style={{ position: 'absolute', left: 12, bottom: 76, width: SIDEBAR - 24, backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.line, padding: 8, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }}>
                <Pressable role="menuitem" onPress={() => { setMenu(false); supabase.auth.signOut(); }}>
                  {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
                    <View style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, backgroundColor: pressed || hovered ? c.sand : 'transparent' }}>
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
