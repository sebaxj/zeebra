import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import axios, {AxiosResponse} from 'axios';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import CookieManager from '@react-native-cookies/cookies';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {RootStackParamList} from '../types/cameraStack.types';

const getCsrfToken = async (): Promise<{token: string; cookie: string}> => {
  try {
    const response: AxiosResponse = await axios.get('http://localhost:8080/csrf-token');
    if (response.headers['set-cookie'] === undefined) throw new Error('No CSRF Token found');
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
    if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
    await AsyncStorage.setItem('jwt', response.headers['set-cookie'][0]);
  } catch (error: unknown) {
    console.log(error);
  }
};

/**
 * Private function to post the image to the server
 * @param {string} uri of image
 */
const postImage = async (uri: string): Promise<{data: any; error: any; meta: any}> => {
  // construct the data form
  const data = new FormData();
  data.append('media', {uri, name: 'post.jpg', type: 'image/jpeg'});
  data.append('location', 'NEW YORK, NY');

  try {
    // clear all cookies
    CookieManager.clearAll();

    // get JWT
    let jwt: string | null = await AsyncStorage.getItem('jwt');
    if (jwt == null) {
      await login();
      jwt = await AsyncStorage.getItem('jwt');
      if (jwt == null) throw new Error('No JWT found');
    }

    // jwt CSRF-Token
    const csrfToken: {token: string; cookie: string} = await getCsrfToken();
    const response: AxiosResponse = await axios.post('http://localhost:8080/p/create', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Cookie: `${jwt};${csrfToken.cookie}`,
        'CSRF-Token': csrfToken.token,
      },
    });
    return response.data;
  } catch (error: unknown) {
    return {data: null, error, meta: null};
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
  contentContainer: {
    flex: 1, // pushes footer to the bottom of the outer container
  },
});

type CreatePostProps = NativeStackScreenProps<RootStackParamList, 'CreatePost'>;

function CreatePost(props: CreatePostProps): JSX.Element {
  // track caption text
  const [text, setText] = React.useState('');
  const {
    route: {
      params: {data},
    },
    navigation,
  } = props;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.contentContainer}>
        <View
          style={{
            height: 120,
            borderBottomColor: '#DEDEDE',
            borderBottomWidth: 1,
          }}>
          <KeyboardAvoidingView
            style={{
              flex: 1,
              flexDirection: 'row',
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}>
            <Image src={data.uri} style={{height: 100, width: 100}} />
            <TextInput
              multiline
              maxLength={360}
              style={{flex: 1, marginLeft: 10}}
              placeholder="Add a caption..."
              onChangeText={newText => setText(newText)}
              value={text}
            />
          </KeyboardAvoidingView>
        </View>
        <View
          style={{
            justifyContent: 'center',
            height: 40,
            borderBottomColor: '#DEDEDE',
            borderBottomWidth: 1,
          }}>
          <View
            style={{
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}>
            <TouchableOpacity onPress={() => console.log('set location')}>
              <Text>Set Location</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View
          style={{
            justifyContent: 'center',
            height: 40,
            borderBottomColor: '#DEDEDE',
            borderBottomWidth: 1,
          }}>
          <View
            style={{
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}>
            <TouchableOpacity onPress={() => console.log('add tags')}>
              <Text>Add Tags</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View
          style={{
            justifyContent: 'center',
            height: 40,
            borderBottomColor: '#DEDEDE',
            borderBottomWidth: 1,
          }}>
          <View
            style={{
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}>
            <TouchableOpacity onPress={() => console.log('tag people')}>
              <Text>Tag People</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <View
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          height: 50,
          backgroundColor: '#EC555E',
        }}>
        <TouchableOpacity
          onPress={() => {
            postImage(data.uri).then((response: {data: any; error: any; meta: any}) => {
              if (response.error) console.log(response.error); // TODO: implement logging
              else console.log(response.data);
              navigation.navigate('Camera');
            });
          }}>
          <Text style={{color: '#FFFFFF', fontSize: 24}}>Post</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default CreatePost;
