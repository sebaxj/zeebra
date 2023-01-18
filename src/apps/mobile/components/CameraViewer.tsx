import React from 'react';
import {Image, SafeAreaView, StyleSheet} from 'react-native';
import AntDesign from 'react-native-vector-icons/AntDesign';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

type CameraViewerProps = {
  uri: string;
  base64: string;
  onCancel: () => void;
  onSend: (uri: string, base64: string) => Promise<void>;
};

function CameraViewer(props: CameraViewerProps): JSX.Element {
  return (
    <SafeAreaView style={styles.imageContainer}>
      <AntDesign name="close" size={40} style={styles.close} onPress={() => props.onCancel()} />
      <Image src={props.uri} style={styles.preview} />
      <FontAwesome name="send-o" size={35} style={styles.send} onPress={props.onSend(props.uri, props.base64)} />
    </SafeAreaView>
  );
}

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

export default CameraViewer;
