import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Authentication from './Authentication';
import SmsCodeScreen from './SmsCodeScreen';
import ForgotPassword from './ForgotPassword';
import ResetPassword from './ResetPassword';
import Registration from './Registration';

const AuthorizationStackNav =
  createNativeStackNavigator<NavigationTypes.AuthenticationStackParamList>();

export default function AuthenticationStack(): JSX.Element {
  return (
    <AuthorizationStackNav.Navigator>
      <AuthorizationStackNav.Screen
        name="Login"
        component={Authentication}
        options={{ headerShown: false }}
      />
      <AuthorizationStackNav.Screen
        name="SmsCodeScreen"
        component={SmsCodeScreen}
        options={{ headerShown: false }}
      />
      <AuthorizationStackNav.Screen
        name="Registration"
        component={Registration}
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
