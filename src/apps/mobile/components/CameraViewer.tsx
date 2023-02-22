import React from 'react';
import { Image, SafeAreaView, StyleSheet, View } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TakePictureResponse } from 'react-native-camera';
import { horizontalScale, scaleFont } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  preview: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    resizeMode: 'cover',
  },
  header: {
    zIndex: 1,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  cancelButton: {
    marginHorizontal: horizontalScale(15),
  },
  footer: {
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  sendButton: {
    marginHorizontal: horizontalScale(15),
    marginVertical: horizontalScale(15),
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
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <AntDesign
          name="close"
          size={scaleFont(35)}
          style={styles.cancelButton}
          color="#FFFFFF"
          onPress={() => navigation.navigate('Camera')}
        />
      </View>
      <Image src={data.uri} style={styles.preview} />
      <View style={styles.footer}>
        <FontAwesome
          name="send-o"
          size={scaleFont(30)}
          style={styles.sendButton}
          color="#FFFFFF"
          onPress={() => navigation.navigate('CreatePost', { data: data as TakePictureResponse })}
        />
      </View>
    </SafeAreaView>
  );
}

export default CameraViewer;
