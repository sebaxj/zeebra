import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Map from './Map';
import Search from './Search';
import Invite from './Invite';
import Profile from './Profile';
import Settings from './Settings';
import Activity from './Activity';
import PostCard from './PostCard';
import InviteConfirm from './InviteConfirm';
import AddFriends from './AddFriends';

const MapStackNav = createNativeStackNavigator();

function MapStack(): JSX.Element {
  return (
    <MapStackNav.Navigator>
      <MapStackNav.Screen name="Map" component={Map} options={{ headerShown: false }} />
      <MapStackNav.Screen name="Search" component={Search} options={{ headerShown: false }} />
      <MapStackNav.Screen name="Invite" component={Invite} options={{ headerShown: false }} />
      <MapStackNav.Screen name="Activity" component={Activity} />
      <MapStackNav.Screen
        name="SearchProfile"
        component={Profile}
        options={{ headerShown: false }}
      />
      <MapStackNav.Screen name="Settings" component={Settings} />
      <MapStackNav.Screen name="PostCard" component={PostCard} />
      <MapStackNav.Screen
        name="InviteConfirm"
        component={InviteConfirm}
        options={{ headerShown: false }}
      />
      <MapStackNav.Screen
        name="AddFriends"
        component={AddFriends}
        options={{ headerShown: false }}
      />
    </MapStackNav.Navigator>
  );
}

export default MapStack;
