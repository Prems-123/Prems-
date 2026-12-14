// Ancienne adresse de la page Règles, devenue la FAQ : les liens déjà partagés restent valables.
import { Redirect } from 'expo-router';

export default function Regles() {
  return <Redirect href="/faq" />;
}
