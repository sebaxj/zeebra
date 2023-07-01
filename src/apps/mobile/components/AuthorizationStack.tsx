import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Authorization from './Authorization';
import SmsCodeScreen from './SmsCodeScreen';
import ForgotPassword from './ForgotPassword';
import ResetPassword from './ResetPassword';

const AuthorizationStackNav =
  createNativeStackNavigator<NavigationTypes.AuthorizationStackParamList>();

export default function AuthorizationStack(): JSX.Element {
  return (
    <AuthorizationStackNav.Navigator>
      <AuthorizationStackNav.Screen
        name="Login"
        component={Authorization}
        options={{ headerShown: false }}
      />
      <AuthorizationStackNav.Screen
        name="SmsCodeScreen"
        component={SmsCodeScreen}
        options={{ headerShown: false }}
      />
      <AuthorizationStackNav.Screen
        name="ForgotPassword"
        component={ForgotPassword}
        options={{ title: 'Forgot Password' }}
      />
      <AuthorizationStackNav.Screen
        name="ResetPassword"
        component={ResetPassword}
        options={{ title: 'Reset Password' }}
      />
    </AuthorizationStackNav.Navigator>
  );
}
