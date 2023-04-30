import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Invite from './Invite';
import InviteConfirm from './InviteConfirm';

const InviteStackNavigator = createNativeStackNavigator();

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
