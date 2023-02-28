import React from 'react';
import { TouchableOpacity } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Camera from './Camera';
import CreatePost from './CreatePost';
import CameraViewer from './CameraViewer';

const CameraStackNavigation = createNativeStackNavigator();

function CameraStack(): JSX.Element {
  return (
    <CameraStackNavigation.Navigator initialRouteName="Camera">
      <CameraStackNavigation.Screen
        name="Camera"
        component={Camera}
        options={{ headerShown: false }}
      />
      <CameraStackNavigation.Screen
        name="CameraViewer"
        component={CameraViewer}
        options={{ headerShown: false }}
      />
      <CameraStackNavigation.Screen
        name="CreatePost"
        component={CreatePost}
        options={{
          headerTitle: 'New Post',
        }}
      />
    </CameraStackNavigation.Navigator>
  );
}

export default CameraStack;
