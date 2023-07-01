import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AppStack from './AppStack';
import AuthorizationStack from './AuthorizationStack';
import { useAuth } from '../auth/AuthProvider';
import Loading from './Loading';

// Deep Links
const linking = {
  prefixes: ['https://zeebra.app', 'https://www.zeebra.app', 'zeebra://'],
  config: {
    screens: {
      MapStack: {
        screens: {
          Map: '/event/:eventType/:eventId',
        },
      },
    },
  },
};

function Router(): JSX.Element {
  const { jwt, loading } = useAuth();

  if (loading) return <Loading />;

  return (
    <NavigationContainer linking={linking}>
      {jwt ? <AppStack /> : <AuthorizationStack />}
    </NavigationContainer>
  );
}

export default Router;
