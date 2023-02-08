import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Profile from './Profile';
import Settings from './Settings';

const ProfileStackNav = createNativeStackNavigator();

function ProfileStack(): JSX.Element {
  return (
    <ProfileStackNav.Navigator>
      <ProfileStackNav.Screen
        name="Profile"
        component={Profile}
        options={{ headerShown: false }}
      ></ProfileStackNav.Screen>
      <ProfileStackNav.Screen name="Settings">{() => <Settings />}</ProfileStackNav.Screen>
    </ProfileStackNav.Navigator>
  );
}

export default ProfileStack;
