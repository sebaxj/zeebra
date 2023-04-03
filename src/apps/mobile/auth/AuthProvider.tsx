import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import { Alert } from 'react-native';
import React from 'react';
import jwt_decode from 'jwt-decode';
import { login, submitVerificationCode } from '../api/zeebra.api';

interface AuthContextData {
  jwt: string | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  verify: (code: string, tempToken: string) => Promise<void>;
  decodeJWT: () => {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    googleAuth: boolean;
    iat: number;
    exp: number;
  };
}

interface AuthProviderProps {
  children: React.ReactNode;
}

const AuthContext = React.createContext<AuthContextData>({} as AuthContextData);

function AuthProvider({ children }: AuthProviderProps): JSX.Element {
  // auth data
  const [jwt, setJwt] = React.useState<string | null>(null);

  // loading state
  const [loading, setLoading] = React.useState(true);

  const value = React.useMemo(
    () => ({
      jwt,
      loading,
      signIn: async (username: string, password: string) => {
        try {
          // login user
          setLoading(true);
          await login(username, password);

          // get JWT from AsyncStorage
          const currentJwt: string | null = await AsyncStorage.getItem('jwt');
          if (currentJwt === null) throw new Error('No JWT found');

          // set JWT
          setJwt(currentJwt);

          // save credentials in keychain
          Alert.alert(
            'Would you like to update your credentials in your Keychain?',
            'You may change your decision at any time.',
            [
              {
                text: 'Not Now',
                style: 'cancel',
              },
              {
                text: 'OK',
                onPress: async () => {
                  await Keychain.setGenericPassword(username, password, {
                    service: 'com.zeebra.app',
                    accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
                    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED,
                  });
                },
              },
            ],
          );
        } catch (error: unknown) {
          console.log(error);
          setJwt(null);
        } finally {
          setLoading(false);
        }
      },
      signOut: async () => {
        try {
          // logout
          await AsyncStorage.removeItem('jwt');
          setJwt(null);
        } catch (error: unknown) {
          console.log(error);
        }
      },
      verify: async (code: string, tempToken: string) => {
        try {
          // submit verification code
          setLoading(true);
          await submitVerificationCode(code, tempToken);

          // get JWT from AsyncStorage
          const currentJwt: string | null = await AsyncStorage.getItem('jwt');
          if (currentJwt === null) throw new Error('No JWT found');

          // set JWT
          setJwt(currentJwt);
        } catch (error: unknown) {
          console.log(error);
          setJwt(null);
        } finally {
          setLoading(false);
        }
      },

      decodeJWT: (): {
        id: string;
        username: string;
        firstName: string;
        lastName: string;
        googleAuth: boolean;
        iat: number;
        exp: number;
      } => {
        return jwt_decode(jwt as string);
      },
    }),
    [jwt, loading],
  );

  React.useEffect(() => {
    setLoading(true);
    AsyncStorage.getItem('jwt')
      .then((currentJwt: string | null) => {
        // if jwt is not null but is expired, set to null
        if (currentJwt) {
          const decoded: {
            exp: number;
            firstName: string;
            googleAuth: boolean;
            iat: number;
            id: string;
            lastName: string;
            username: string;
          } = jwt_decode(currentJwt);
          const expiresAt: Date = new Date(0);
          expiresAt.setUTCSeconds(decoded.exp);

          if (expiresAt < new Date()) {
            AsyncStorage.removeItem('jwt');
            setJwt(null);
          } else {
            setJwt(currentJwt);
          }
        }
      })
      .catch((error: unknown) => {
        // TODO: enable logging
        console.log(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth(): AuthContextData {
  const context = React.useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}

export { AuthContext, AuthProvider, useAuth };
