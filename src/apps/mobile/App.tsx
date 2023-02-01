import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CameraStack from './components/CameraStack';
import Explore from './components/Explore';
import ProfileStack from './components/ProfileStack';
import Login from './components/Login';

const Tab = createBottomTabNavigator();

function App(): JSX.Element {
  const [jwt, setJwt] = React.useState<string | null>();

  React.useEffect(() => {
    AsyncStorage.getItem('jwt')
      .then((currentJwt: string | null) => {
        setJwt(currentJwt);
      })
      .catch((error: unknown) => {
        // TODO: enable logging
        console.log(error);
      });
  }, []);

  return jwt === null ? (
    <Login setJwt={setJwt} />
  ) : (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{ headerShown: false, tabBarShowLabel: false }}
        initialRouteName="Explore"
        backBehavior="order"
      >
        <Tab.Screen
          name="Explore"
          component={Explore}
          options={{
            tabBarBadge: 3,
            tabBarIcon: ({ color, size }) => <FontAwesome5 name="globe-americas" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="CameraStack"
          component={CameraStack}
          options={{
            tabBarIcon: ({ color, size }) => <FontAwesome5 name="camera" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="ProfileStack"
          options={{
            tabBarIcon: ({ color, size }) => <FontAwesome5 name="user-circle" color={color} size={size} />,
          }}
        >
          {() => <ProfileStack username="sebastian" setJwt={setJwt} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default App;
