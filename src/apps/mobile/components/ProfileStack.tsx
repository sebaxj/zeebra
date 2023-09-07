import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MyProfile from './MyProfile';
import Settings from './Settings';

const ProfileStackNav = createNativeStackNavigator();

function ProfileStack(): JSX.Element {
  return (
    <ProfileStackNav.Navigator>
      <ProfileStackNav.Screen
        name="MyProfile"
        component={MyProfile}
        options={{ headerShown: false }}
      />
      <ProfileStackNav.Screen
        name="Settings"
        component={Settings}
        options={{ headerShown: false }}
      />
    </ProfileStackNav.Navigator>
  );
}

export default ProfileStack;
