import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AppStack from './AppStack';
import LoginStack from './LoginStack';
import { useAuth } from '../auth/AuthProvider';
import Loading from './Loading';

function Router(): JSX.Element {
  const { jwt, loading } = useAuth();

  if (loading) return <Loading />;

  return <NavigationContainer>{jwt ? <AppStack /> : <LoginStack />}</NavigationContainer>;
}

export default Router;
