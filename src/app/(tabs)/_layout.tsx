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
        <View style={{ backgroundColor: c.bg, paddingHorizontal: 12, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10) }}>
          <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderWidth: 2, borderColor: c.stroke, borderRadius: 22, padding: 6 }}>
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
                  style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 }}
                >
                  <View style={{
                    width: 44, height: 30, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: focused ? c.sun : 'transparent', borderWidth: focused ? 2 : 0, borderColor: '#1B1A2E',
                  }}>
                    <Icon name={tab.icon} size={focused ? 18 : 20} color={focused ? '#1B1A2E' : c.text3} stroke={focused ? 2.4 : 2} />
                  </View>
                  <T style={{ fontSize: 11, fontFamily: focused ? font.bodyHeavy : font.bodyBold, color: focused ? c.text : c.text3 }}>{tab.title}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    >
      {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />)}
    </Tabs>
  );
}
