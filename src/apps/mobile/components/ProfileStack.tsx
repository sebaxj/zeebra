import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Profile from './Profile';
import Settings from './Settings';

const ProfileStackNav = createNativeStackNavigator();

interface ProfileStackProps {
  username: string;
  setJwt: (jwt: string | null) => void;
}

function ProfileStack(props: ProfileStackProps): JSX.Element {
  const { username, setJwt } = props;
  return (
    <ProfileStackNav.Navigator>
      <ProfileStackNav.Screen name="Profile" options={{ headerShown: false }}>
        {() => <Profile username={username} />}
      </ProfileStackNav.Screen>
      <ProfileStackNav.Screen name="Settings">{() => <Settings setJwt={setJwt} />}</ProfileStackNav.Screen>
    </ProfileStackNav.Navigator>
  );
}

export default ProfileStack;
