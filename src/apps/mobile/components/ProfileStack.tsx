import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Profile from './Profile';
import Settings from './Settings';

const ProfileStackNav = createNativeStackNavigator();

interface ProfileStackProps {
  username: string;
}

function ProfileStack(props: ProfileStackProps): JSX.Element {
  const { username } = props;
  return (
    <ProfileStackNav.Navigator>
      <ProfileStackNav.Screen name="Profile" options={{ headerShown: false }}>
        {() => <Profile username={username} />}
      </ProfileStackNav.Screen>
      <ProfileStackNav.Screen name="Settings">{() => <Settings />}</ProfileStackNav.Screen>
    </ProfileStackNav.Navigator>
  );
}

export default ProfileStack;
