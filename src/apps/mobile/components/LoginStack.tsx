import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from './Login';
import SmsCodeScreen from './SmsCodeScreen';
import ForgotPassword from './ForgotPassword';
import ResetPassword from './ResetPassword';

const LoginStackNav = createNativeStackNavigator<NavigationTypes.LoginStackParamList>();

interface LoginStackProps {}

function LoginStack(props: LoginStackProps): JSX.Element {
  return (
    <LoginStackNav.Navigator>
      <LoginStackNav.Screen name="Login" component={Login} options={{ headerShown: false }} />
      <LoginStackNav.Screen
        name="SmsCodeScreen"
        component={SmsCodeScreen}
        options={{ headerShown: false }}
      />
      <LoginStackNav.Screen
        name="ForgotPassword"
        component={ForgotPassword}
        options={{ title: 'Forgot Password' }}
      />
      <LoginStackNav.Screen
        name="ResetPassword"
        component={ResetPassword}
        options={{ title: 'Reset Password' }}
      />
    </LoginStackNav.Navigator>
  );
}

export default LoginStack;
