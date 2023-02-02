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
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import CookieManager from '@react-native-cookies/cookies';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../types/cameraStack.types';
import { postImage } from '../api/zeebra.api';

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
      params: { data },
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
          }}
        >
          <KeyboardAvoidingView
            style={{
              flex: 1,
              flexDirection: 'row',
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}
          >
            <Image src={data.uri} style={{ height: 100, width: 100 }} />
            <TextInput
              multiline
              maxLength={360}
              style={{ flex: 1, marginLeft: 10 }}
              placeholder="Add a caption..."
              onChangeText={(newText) => setText(newText)}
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
          }}
        >
          <View
            style={{
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}
          >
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
          }}
        >
          <View
            style={{
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}
          >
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
          }}
        >
          <View
            style={{
              marginLeft: 20,
              marginRight: 20,
              marginTop: 10,
              marginBottom: 10,
            }}
          >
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
        }}
      >
        <TouchableOpacity
          onPress={() => {
            postImage(data.uri).then((response: { data: any; error: any; meta: any }) => {
              if (response.error) console.log(response.error); // TODO: implement logging
              else console.log(response.data);
              navigation.navigate('Camera');
            });
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 24 }}>Post</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default CreatePost;
