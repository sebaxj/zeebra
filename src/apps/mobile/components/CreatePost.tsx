import React from 'react';
import {Image, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import Entypo from 'react-native-vector-icons/Entypo';
import axios from 'axios';

type CreatePostProps = {
  uri: string;
  base64: string;
  onCancel: () => void;
  onSend: (uri: string, base64: string) => void;
};

function CreatePost(props: CreatePostProps): JSX.Element {
  // track caption text
  const [text, setText] = React.useState('');

  return (
    <SafeAreaView style={styles.container}>
      <View
        style={{
          justifyContent: 'space-between',
          alignItems: 'center',
          flexDirection: 'row',
          height: 30,
          borderBottomColor: '#DEDEDE',
          borderBottomWidth: 1,
          marginHorizontal: 20,
        }}>
        <Entypo name="chevron-thin-left" size={25} onPress={() => props.onCancel()} />
        <Text style={{fontWeight: 'bold', fontSize: 18}}>New Post</Text>
        <TouchableOpacity style={{}} onPress={() => props.onSend(props.uri, props.base64)}>
          <Text style={{color: 'blue', fontSize: 16}}>Post</Text>
        </TouchableOpacity>
      </View>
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
          <Image src={props.uri} style={{height: 100, width: 100}} />
          <TextInput
            multiline={true}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
});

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
