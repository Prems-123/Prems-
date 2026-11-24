// Onglets partagés : barre du bas (mobile) et barre latérale (ordinateur).
import { router, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { SIDEBAR } from '../lib/layout';
import { useTheme } from '../theme/tokens';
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
    <View role="navigation" style={{ width: SIDEBAR, padding: 20, gap: 28, borderRightWidth: 2, borderColor: c.stroke, backgroundColor: c.bg }}>
      <T v="display" style={{ fontSize: 30, lineHeight: 34 }}>Face B</T>
      <View style={{ gap: 8, flex: 1 }}>
        {TABS.map((t) => {
          const on = t.name === active;
          return (
            <Pressable key={t.name} role="link" aria-current={on ? 'page' : undefined} onPress={() => router.navigate(t.href)}>
              {({ pressed }) => (
                <Row gap={12} style={{
                  minHeight: 48, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2,
                  borderColor: on ? '#1B1A2E' : 'transparent', backgroundColor: on ? c.sun : pressed ? c.sand : 'transparent',
                }}>
                  <Icon name={t.icon} size={22} color={on ? '#1B1A2E' : c.text3} />
                  <T v="label" color={on ? '#1B1A2E' : c.text2}>{t.title}</T>
                </Row>
              )}
            </Pressable>
          );
        })}
      </View>
      {profile ? (
        <Row gap={10}>
          <Avatar pseudo={profile.pseudo} me size={36} />
          <T v="label" numberOfLines={1} style={{ flex: 1 }}>{profile.pseudo}</T>
        </Row>
      ) : null}
    </View>
  );
}
