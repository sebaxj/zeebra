import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Camera from './Camera';
import CreatePost from './CreatePost';
import CameraViewer from './CameraViewer';

const CameraStackNavigation = createNativeStackNavigator();

type CameraStackProps = void;

function CameraStack(props: CameraStackProps): JSX.Element {
  return (
    <CameraStackNavigation.Navigator initialRouteName="Camera">
      <CameraStackNavigation.Screen name="Camera" component={Camera} options={{headerShown: false}} />
      <CameraStackNavigation.Screen name="CameraViewer" component={CameraViewer} options={{headerShown: false}} />
      <CameraStackNavigation.Screen name="CreatePost" component={CreatePost} />
    </CameraStackNavigation.Navigator>
  );
}

export default CameraStack;
