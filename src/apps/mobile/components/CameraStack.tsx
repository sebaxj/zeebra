import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Camera from './Camera';
import CreatePost from './CreatePost';

const CameraStackNavigation = createNativeStackNavigator<NavigationTypes.CameraStackParamList>();

function CameraStack(): JSX.Element {
  return (
    <CameraStackNavigation.Navigator initialRouteName="Camera">
      <CameraStackNavigation.Screen
        name="Camera"
        component={Camera}
        options={{ headerShown: false }}
      />
      <CameraStackNavigation.Screen
        name="CreatePost"
        component={CreatePost}
        options={{
          headerShown: false,
        }}
      />
    </CameraStackNavigation.Navigator>
  );
}

export default CameraStack;
