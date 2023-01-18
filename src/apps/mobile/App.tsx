import React from 'react';
import {SafeAreaView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import Camera from './components/Camera';

const Tab = createBottomTabNavigator();

function Explore(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <Text>Screen 1</Text>
    </View>
  );
}

function Search(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <Text>Screen 3</Text>
    </View>
  );
}

function Profile(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <Text>Screen 4</Text>
    </View>
  );
}

function App(): JSX.Element {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{headerShown: false, tabBarShowLabel: false}}
        initialRouteName="Explore"
        backBehavior="order">
        <Tab.Screen
          name="Explore"
          component={Explore}
          options={{
            tabBarBadge: 3,
            tabBarIcon: ({color, size}) => <FontAwesome5 name="globe-americas" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="Capture"
          component={Camera}
          options={{
            tabBarIcon: ({color, size}) => <FontAwesome5 name="camera" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="Search"
          component={Search}
          options={{
            tabBarIcon: ({color, size}) => <FontAwesome5 name="search" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="Profile"
          component={Profile}
          options={{
            tabBarIcon: ({color, size}) => <FontAwesome5 name="user-circle" color={color} size={size} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({});

export default App;
