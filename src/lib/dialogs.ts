// Confirmation et partage : versions navigateur et natives.
import * as Clipboard from 'expo-clipboard';
import { Alert, Platform, Share } from 'react-native';

export function confirm(title: string, message: string, action: string, onConfirm: () => void, destructive = false) {
  if (Platform.OS === 'web') {
    // Alert.alert ne fait rien dans un navigateur.
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: action, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}

/** Renvoie 'copied' si le lien a été copié faute de feuille de partage. */
export async function shareText(message: string): Promise<'shared' | 'copied' | 'dismissed'> {
  if (Platform.OS === 'web') {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: message });
        return 'shared';
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return 'dismissed';
      }
    }
    await Clipboard.setStringAsync(message);
    return 'copied';
  }
  await Share.share({ message });
  return 'shared';
}
