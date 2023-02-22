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
import { postImage } from '../api/zeebra.api';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1, // pushes footer to the bottom of the outer container
  },
  postCaption: {
    borderBottomColor: '#DEDEDE',
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: horizontalScale(20),
    paddingVertical: verticalScale(10),
  },
  optionsSection: {
    justifyContent: 'center',
    borderBottomColor: '#DEDEDE',
    borderBottomWidth: 1,
    paddingHorizontal: horizontalScale(20),
    paddingVertical: verticalScale(10),
  },
  postButton: {
    justifyContent: 'center',
    alignItems: 'center',
    height: verticalScale(50),
    backgroundColor: '#EC555E',
  },
  errorSection: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'red',
    paddingVertical: verticalScale(10),
    paddingHorizontal: horizontalScale(20),
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: scaleFont(14),
  },
});

type CreatePostProps = NativeStackScreenProps<NavigationTypes.CameraStackParamList, 'CreatePost'>;

function CreatePost(props: CreatePostProps): JSX.Element {
  // track caption text
  const [text, setText] = React.useState<string>('');
  const [error, setError] = React.useState<string>('');
  const [location, setLocation] = React.useState<number[]>([]);

  const {
    route: {
      params: { data },
    },
    navigation,
  } = props;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.contentContainer}>
        {error ? (
          <View style={styles.errorSection}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        <KeyboardAvoidingView style={styles.postCaption}>
          <Image
            src={data.uri}
            style={{ height: verticalScale(100), width: horizontalScale(100) }}
          />
          <TextInput
            multiline
            maxLength={360}
            style={{ flex: 1, marginLeft: horizontalScale(10) }}
            placeholder="Add a caption..."
            onChangeText={(newText) => setText(newText)}
            value={text}
          />
        </KeyboardAvoidingView>
        <View style={styles.optionsSection}>
          <TouchableOpacity onPress={() => console.log('set location')}>
            <Text>Set Location</Text>
          </TouchableOpacity>
        </View>
        {/*
        // TODO: implement tags
        <View style={styles.optionsSection}>
          <TouchableOpacity onPress={() => console.log('add tags')}>
            <Text>Add Tags</Text>
          </TouchableOpacity>
        </View>
        */}
      </View>
      <View style={styles.postButton}>
        <TouchableOpacity
          onPress={() => {
            if (typeof location[0] !== 'number' ?? typeof location[1] !== 'number') {
              setError('Please set a location');
              return;
            }
            if (!data) {
              navigation.navigate('Camera');
            }

            postImage(data.uri, [location[0], location[1]], text)
              .then((response: ApiResponse) => {
                navigation.navigate('Camera');
              })
              .catch((err: unknown) => {
                // TODO: implement handler
                setError('Error posting image');
              });
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: scaleFont(24) }}>Post</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default CreatePost;
