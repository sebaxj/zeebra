import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Profile from './Profile';
import Settings from './Settings';

const SettingsStack = createNativeStackNavigator();

interface ProfileStackProps {
  username: string;
}

function ProfileStack(props: ProfileStackProps): JSX.Element {
  const {username} = props;
  return (
    <SettingsStack.Navigator>
      <SettingsStack.Screen name="Profile" options={{headerShown: false}}>
        {() => <Profile username={username} />}
      </SettingsStack.Screen>
      <SettingsStack.Screen name="Settings" component={Settings} />
    </SettingsStack.Navigator>
  );
}

export default ProfileStack;
