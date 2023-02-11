import React from 'react';
import { Image, SafeAreaView, StyleSheet } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TakePictureResponse } from 'react-native-camera';

const styles = StyleSheet.create({
  imageContainer: {
    flex: 1,
    flexDirection: 'column',
  },
  preview: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  close: {
    alignSelf: 'flex-end',
    marginRight: 20,
  },
  send: {
    position: 'absolute',
    bottom: 20,
    right: 25,
  },
});

type CameraViewerProps = NativeStackScreenProps<
  NavigationTypes.CameraStackParamList,
  'CameraViewer'
>;

function CameraViewer(props: CameraViewerProps): JSX.Element {
  const {
    route: {
      params: { data },
    },
    navigation,
  } = props;
  return (
    <SafeAreaView style={styles.imageContainer}>
      <AntDesign
        name="close"
        size={40}
        style={styles.close}
        onPress={() => navigation.navigate('Camera')}
      />
      <Image src={data.uri} style={styles.preview} />
      <FontAwesome
        name="send-o"
        size={35}
        style={styles.send}
        onPress={() => navigation.navigate('CreatePost', { data: data as TakePictureResponse })}
      />
    </SafeAreaView>
  );
}

export default CameraViewer;
