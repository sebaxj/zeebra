import React from 'react';
import {Image, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import axios from 'axios';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList} from '../types/cameraStack.types';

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
          <View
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
        <TouchableOpacity onPress={() => console.log('TODO: send post')}>
          <Text style={{color: '#FFFFFF', fontSize: 24}}>Post</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

/**
 * Private function to post the image to the server
 * @param {string} uri
 * @param {string} base64
 */
const postImage = async (uri: string, base64: string): Promise<void> => {
  // TODO: get csrf token from cookie
  // TODO: get JWT
  const data = new FormData();
  data.append('media', base64);
  data.append('location', 'NEW YORK, NY');
  try {
    const response: {data: any; error: any; meta: any} = await axios.post('http://localhost:8080/p/', data, {
      headers: {'Content-Type': 'multipart/form-data', Cookie: 'JWT;csrf', 'CSRF-Token': ''},
      withCredentials: true,
    });
  } catch (error: unknown) {
    console.log(error);
  }
};

export default CreatePost;
