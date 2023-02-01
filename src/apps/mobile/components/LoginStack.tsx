import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from './Login';
import SmsCodeScreen from './SmsCodeScreen';
import ForgotPassword from './ForgotPassword';
import { LoginStackParamList } from '../types/cameraStack.types';

const LoginStackNav = createNativeStackNavigator<LoginStackParamList>();

interface LoginStackProps {
  setJwt: (jwt: string | null) => void;
}

function LoginStack(props: LoginStackProps): JSX.Element {
  const { setJwt } = props;

  return (
    <LoginStackNav.Navigator>
      <LoginStackNav.Screen name="Login" options={{ headerShown: false }}>
        {(childProps) => <Login {...childProps} setJwt={setJwt} />}
      </LoginStackNav.Screen>
      <LoginStackNav.Screen name="SmsCodeScreen" component={SmsCodeScreen} options={{ headerShown: false }} />
      <LoginStackNav.Screen name="ForgotPassword" component={ForgotPassword} options={{ headerShown: false }} />
    </LoginStackNav.Navigator>
  );
}

export default LoginStack;
