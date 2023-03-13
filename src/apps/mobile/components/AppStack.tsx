import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import CameraStack from './CameraStack';
import MapStack from './MapStack';
import ProfileStack from './ProfileStack';
import { LocationProvider } from './LocationProvider';

const Tab = createBottomTabNavigator();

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
            tabBarBadge: 3,
            tabBarIcon: ({ color, size }) => (
              <FontAwesome5 name="globe-americas" color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="CameraStack"
          component={CameraStack}
          options={{
            tabBarIcon: ({ color, size }) => (
              <FontAwesome5 name="camera" color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="ProfileStack"
          options={{
            tabBarIcon: ({ color, size }) => (
              <FontAwesome5 name="user-circle" color={color} size={size} />
            ),
          }}
        >
          {() => <ProfileStack />}
        </Tab.Screen>
      </Tab.Navigator>
    </LocationProvider>
  );
}

export default AppStack;
