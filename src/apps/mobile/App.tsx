import React from 'react';
import {SafeAreaView, StyleSheet, Text, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

const Tab = createBottomTabNavigator();

function Screen1(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <Text>Screen 1</Text>
    </View>
  );
}

function Screen2(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <Text>Screen 2</Text>
    </View>
  );
}

function Screen3(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <Text>Screen 3</Text>
    </View>
  );
}

function Screen4(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <Text>Screen 4</Text>
    </View>
  );
}

function App(): JSX.Element {
  return (
    <NavigationContainer>
      <Tab.Navigator>
        <Tab.Screen
          name="Screen1"
          component={Screen1}
          options={{
            tabBarBadge: 3,
            tabBarIcon: ({color, size}) => <FontAwesome5 name="globe-americas" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="Screen2"
          component={Screen2}
          options={{
            tabBarIcon: ({color, size}) => <FontAwesome5 name="camera" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="Screen3"
          component={Screen3}
          options={{
            tabBarIcon: ({color, size}) => <FontAwesome5 name="user-friends" color={color} size={size} />,
          }}
        />
        <Tab.Screen
          name="Screen4"
          component={Screen4}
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
