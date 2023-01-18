import React from 'react';
import {SafeAreaView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import Camera from './components/Camera';
import Explore from './components/Explore';
import axios, {AxiosResponse} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CookieManager from '@react-native-cookies/cookies';

const Tab = createBottomTabNavigator();

const getCsrfToken = async (): Promise<{token: string; cookie: string}> => {
  try {
    const response: AxiosResponse = await axios.get('http://localhost:8080/csrf-token');
    if (response.headers['set-cookie'] == undefined) throw new Error('No CSRF Token found');
    return {token: response.data.data, cookie: response.headers['set-cookie'][0]};
  } catch (error: unknown) {
    console.log(error);
    return {token: '', cookie: ''};
  }
};

const login = async (): Promise<void> => {
  try {
    CookieManager.clearAll();
    const csrfToken: {token: string; cookie: string} = await getCsrfToken();
    const response: AxiosResponse = await axios.post(
      'http://localhost:8080/user/login',
      {username: 'sebastian', password: 'Test123!'},
      {
        headers: {'Content-Type': 'application/json', Cookie: csrfToken.cookie, 'CSRF-Token': csrfToken.token},
      },
    );

    // store JWT in AsyncStorage
    if (response.headers['set-cookie'] == undefined) throw new Error('No JWT found');
    await AsyncStorage.setItem('jwt', response.headers['set-cookie'][0]);
  } catch (error: unknown) {
    console.log(error);
  }
};

const getPosts = async () => {
  try {
    CookieManager.clearAll();
    let jwt: string | null = await AsyncStorage.getItem('jwt');
    if (jwt == null) {
      await login();
      jwt = await AsyncStorage.getItem('jwt');
      if (jwt == null) throw new Error('No JWT found');
    }

    const response: AxiosResponse = await axios.get('http://localhost:8080/p/all', {
      headers: {Cookie: jwt},
    });
    console.log(response.data.data);
  } catch (error: unknown) {
    console.log(error);
  }
};

function Search(): JSX.Element {
  return (
    <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
      <TouchableOpacity onPress={() => getPosts()}>
        <Text>Get Posts</Text>
      </TouchableOpacity>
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
  const [jwt, setJwt] = React.useState<string | null>();

  return jwt == null ? (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        onPress={async () => {
          try {
            // login user
            await login();

            // get JWT from AsyncStorage
            const jwt: string | null = await AsyncStorage.getItem('jwt');
            if (jwt == null) throw new Error('No JWT found');
            setJwt(jwt);
          } catch (error: unknown) {
            console.log(error);
          }
        }}>
        <Text>Login</Text>
      </TouchableOpacity>
    </SafeAreaView>
  ) : (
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default App;
