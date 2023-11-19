import React from 'react';
import { Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import jwt_decode from 'jwt-decode';
import AppStack from './AppStack';
import AuthenticationStack from './AuthenticationStack';
import { useAppSelector, useAppDispatch } from '../redux/hooks';
import Loading from './Loading';
import { setJwt } from '../redux/features/authenticationSlice';

// Deep Links
const linking = {
  prefixes: ['https://zeebra.app', 'https://www.zeebra.app', 'zeebra://'],
  config: {
    screens: {
      MapStack: {
        screens: {
          Map: '/event/:eventId',
        },
      },
    },
  },
};

function Router(): JSX.Element {
  // get authentication state from redux store
  const isLoggedIn: Jwt | undefined = useAppSelector((state) => state.authentication.jwt);
  const [loading, setLoading] = React.useState<boolean>(false);
  const dispatch = useAppDispatch();

  // if JWT isn't found in the store, check AsyncStorage
  React.useEffect(() => {
    if (isLoggedIn) return;

    setLoading(true);
    AsyncStorage.getItem('jwt')
      .then((jwt: string | null) => {
        // if jwt is not null but is expired, set to null
        if (jwt) {
          const decoded: Jwt = jwt_decode(jwt);
          const expiresAt: Date = new Date(0);
          expiresAt.setUTCSeconds(decoded.exp);

          if (expiresAt < new Date()) {
            AsyncStorage.removeItem('jwt');
          } else {
            dispatch(setJwt(jwt));
          }
        }
      })
      .catch((err: unknown) => Alert.alert('Oops, our bad...', JSON.stringify(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <NavigationContainer linking={linking}>
      {isLoggedIn ? <AppStack /> : <AuthenticationStack />}
    </NavigationContainer>
  );
}

export default Router;
