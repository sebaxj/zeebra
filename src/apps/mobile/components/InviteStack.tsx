import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Invite from './Invite';
import InviteConfirm from './InviteConfirm';

const InviteStackNavigator = createNativeStackNavigator<NavigationTypes.InviteStackParamList>();

/**
 * InviteStack is a stack navigator for the Invite and InviteConfirm screens.
 */
export default function InviteStack(): JSX.Element {
  return (
    <InviteStackNavigator.Navigator>
      <InviteStackNavigator.Screen
        name="Invite"
        component={Invite}
        options={{ headerShown: false }}
      />
      <InviteStackNavigator.Screen
        name="InviteConfirm"
        component={InviteConfirm}
        options={{ headerShown: false }}
      />
    </InviteStackNavigator.Navigator>
  );
}
