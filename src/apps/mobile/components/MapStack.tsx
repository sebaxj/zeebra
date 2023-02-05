import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Map from './Map';
import Search from './Search';
import Invite from './Invite';

const MapStackNav = createNativeStackNavigator();

function MapStack(): JSX.Element {
  return (
    <MapStackNav.Navigator>
      <MapStackNav.Screen name="Map" component={Map} options={{ headerShown: false }} />
      <MapStackNav.Screen name="Search" component={Search} options={{ headerShown: false }} />
      <MapStackNav.Screen name="Invite" component={Invite} />
    </MapStackNav.Navigator>
  );
}

export default MapStack;
