import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import CameraStack from './CameraStack';
import MapStack from './MapStack';
import ProfileStack from './ProfileStack';
import { LocationProvider } from './LocationProvider';
import { Home, Camera, Profile, Invite as InviteIcon } from './icons';
import InviteStack from './InviteStack';

const Tab = createBottomTabNavigator();

/**
 * AppStack component is the main navigation component for the app once authenticated
 */
function AppStack(): JSX.Element {
  return (
    <LocationProvider>
      <Tab.Navigator
        screenOptions={{ headerShown: false, tabBarShowLabel: false }}
        initialRouteName="Map"
        backBehavior="order"
      >
        <Tab.Screen
          name="MapStack"
          component={MapStack}
          options={{
            tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="InviteStack"
          component={InviteStack}
          options={{
            tabBarIcon: ({ color, size }) => <InviteIcon color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="CameraStack"
          component={CameraStack}
          options={{
            tabBarIcon: ({ color, size }) => <Camera color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="ProfileStack"
          component={ProfileStack}
          options={{
            tabBarIcon: ({ color, size }) => <Profile color={color} size={size} />,
          }}
        />
      </Tab.Navigator>
    </LocationProvider>
  );
}

export default AppStack;
