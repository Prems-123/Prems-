// Lien d'invitation : faceb://rejoindre/FACEB-XXXX
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Screen } from '../../components/Screen';
import { Button, Loading, Notice } from '../../components/ui';
import { friendlyError, joinLeague } from '../../lib/api';

export default function Rejoindre() {
  // Pas « code » : ce nom est réservé au retour de connexion Google (?code=).
  const { invitation: code } = useLocalSearchParams<{ invitation: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    joinLeague(code)
      .then((id) => router.replace(`/ligue/${id}`))
      .catch((e) => setError(friendlyError(e)));
  }, [code]);

  return (
    <Screen back title="Invitation">
      {error ? (
        <>
          <Notice kind="error">{error}</Notice>
          <Button label="Voir mes ligues" onPress={() => router.replace('/ligues')} />
        </>
      ) : <Loading />}
    </Screen>
  );
}
