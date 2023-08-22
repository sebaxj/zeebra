import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Map from './Map';
import Search from './Search';
import Profile from './Profile';
import Settings from './Settings';
import Activity from './Activity';
import PostsModal from './PostsModal';
import AddFriends from './AddFriends';

const MapStackNav = createNativeStackNavigator<NavigationTypes.MapStackParamList>();

/**
 * MapStack component is the stack navigator for the map screen
 */
export default function MapStack(): JSX.Element {
  return (
    <MapStackNav.Navigator>
      <MapStackNav.Screen name="Map" component={Map} options={{ headerShown: false }} />
      <MapStackNav.Screen name="Search" component={Search} options={{ headerShown: false }} />
      <MapStackNav.Screen
        name="Notifications"
        component={Activity}
        options={{ headerShown: false }}
      />
      <MapStackNav.Screen name="Profile" component={Profile} options={{ headerShown: false }} />
      <MapStackNav.Screen name="Settings" component={Settings} />
      <MapStackNav.Screen name="PostsModal" component={PostsModal} />
      <MapStackNav.Screen
        name="AddFriends"
        component={AddFriends}
        options={{ headerShown: false }}
      />
    </MapStackNav.Navigator>
  );
}
