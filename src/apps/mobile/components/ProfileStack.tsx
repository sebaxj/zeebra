import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Profile from './Profile';
import Settings from './Settings';

const SettingsStack = createNativeStackNavigator();

interface ProfileStackProps {
  username: string;
  setJwt: (jwt: string | null) => void;
}

function ProfileStack(props: ProfileStackProps): JSX.Element {
  const { username, setJwt } = props;
  return (
    <SettingsStack.Navigator>
      <SettingsStack.Screen name="Profile" options={{ headerShown: false }}>
        {() => <Profile username={username} />}
      </SettingsStack.Screen>
      <SettingsStack.Screen name="Settings">{() => <Settings setJwt={setJwt} />}</SettingsStack.Screen>
    </SettingsStack.Navigator>
  );
}

export default ProfileStack;
