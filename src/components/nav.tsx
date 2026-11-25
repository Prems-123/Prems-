// Onglets partagés : barre du bas (mobile) et barre latérale (ordinateur).
import { router, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { SIDEBAR } from '../lib/layout';
import { font, useTheme } from '../theme/tokens';
import { Icon, type IconName } from './icons';
import { Avatar, Row, T } from './ui';

export const TABS: { name: string; href: '/' | '/pronos' | '/ligues' | '/profil'; title: string; icon: IconName }[] = [
  { name: 'index', href: '/', title: 'Sorties', icon: 'sorties' },
  { name: 'pronos', href: '/pronos', title: 'Mes pronos', icon: 'pronos' },
  { name: 'ligues', href: '/ligues', title: 'Ligues', icon: 'ligues' },
  { name: 'profil', href: '/profil', title: 'Profil', icon: 'profil' },
];

function activeTab(path: string): string {
  if (path.startsWith('/ligue') || path.startsWith('/comparer')) return 'ligues';
  if (path.startsWith('/pronos')) return 'pronos';
  if (path.startsWith('/profil') || path.startsWith('/moderation')) return 'profil';
  return 'index';
}

export function Sidebar() {
  const { c } = useTheme();
  const { profile } = useAuth();
  const active = activeTab(usePathname());
  return (
    <View role="navigation" style={{ width: SIDEBAR, paddingHorizontal: 20, paddingVertical: 28, gap: 32, borderRightWidth: 1, borderColor: c.line, backgroundColor: c.bg }}>
      <T v="h1" style={{ fontSize: 28, lineHeight: 34 }}>Face B</T>
      <View style={{ gap: 2, flex: 1 }}>
        {TABS.map((t) => {
          const on = t.name === active;
          return (
            <Pressable key={t.name} role="link" aria-current={on ? 'page' : undefined} onPress={() => router.navigate(t.href)}>
              {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
                <Row gap={12} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: on || pressed || hovered ? c.sand : 'transparent' }}>
                  <Icon name={t.icon} size={20} color={on ? c.accent : c.text3} stroke={1.7} />
                  <T v="label" color={on ? c.accent : c.text2} style={{ fontFamily: on ? font.semi : font.medium }}>{t.title}</T>
                </Row>
              )}
            </Pressable>
          );
        })}
      </View>
      {profile ? (
        <Row gap={10}>
          <Avatar pseudo={profile.pseudo} me size={32} />
          <T v="label" numberOfLines={1} style={{ flex: 1 }}>{profile.pseudo}</T>
        </Row>
      ) : null}
    </View>
  );
}
