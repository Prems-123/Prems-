import { Tabs } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/icons';
import { TABS } from '../../components/nav';
import { T } from '../../components/ui';
import { useLayout } from '../../lib/layout';
import { font, useTheme } from '../../theme/tokens';

export default function TabLayout() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}
      tabBar={({ state, navigateToTab }) => wide ? null : (
        <View style={{ backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.line, flexDirection: 'row', paddingHorizontal: 8, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8) }}>
          {state.routes.map((route, i) => {
            const tab = TABS.find((t) => t.name === route.name);
            if (!tab) return null;
            const focused = state.index === i;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={tab.title}
                onPress={() => { if (!focused) navigateToTab(route.key); }}
                style={{ flex: 1, alignItems: 'center', gap: 3, minHeight: 44, justifyContent: 'center' }}
              >
                <Icon name={tab.icon} size={24} color={focused ? c.accent : c.text3} stroke={1.7} />
                <T style={{ fontSize: 10, lineHeight: 13, fontFamily: focused ? font.semi : font.medium, color: focused ? c.accent : c.text3 }}>{tab.title}</T>
              </Pressable>
            );
          })}
        </View>
      )}
    >
      {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />)}
    </Tabs>
  );
}
