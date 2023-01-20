import React, {PureComponent} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {RNCamera} from 'react-native-camera';
import CreatePost from './CreatePost';
import CameraViewer from './CameraViewer';
import axios from 'axios';

interface PictureReturnObject {
  width: number;
  height: number;
  uri: string;
  base64: string;
  exif: any;
  pictureOrientation: number;
  deviceOrientation: number;
}

interface VideoReturnObject {
  uri: string;
  videoOrientation: number;
  deviceOrientation: number;
  codec: string;
  isRecordingInterrupted: boolean;
}

interface CameraProps {}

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

export default class Camera extends PureComponent<
  CameraProps,
  {
    type: typeof RNCamera.Constants.Type.back | typeof RNCamera.Constants.Type.front;
    uri: string | null;
    base64: string | null;
  }
> {
  camera: any;

  constructor(props: CameraProps) {
    super(props);
    this.state = {
      type: RNCamera.Constants.Type.back,
      uri: null,
      base64: null,
    };
  }

  private renderCamera(): JSX.Element {
    return (
      <View style={styles.container}>
        <RNCamera
          style={styles.camera}
          ref={ref => {
            this.camera = ref;
          }}
          type={this.state.type}
          flashMode={RNCamera.Constants.FlashMode.auto}
          androidCameraPermissionOptions={{
            title: 'Permission to use camera',
            message: 'We need your permission to use your camera',
            buttonPositive: 'Ok',
            buttonNegative: 'Cancel',
          }}
          androidRecordAudioPermissionOptions={{
            title: 'Permission to use audio recording',
            message: 'We need your permission to use your audio',
            buttonPositive: 'Ok',
            buttonNegative: 'Cancel',
          }}
          captureAudio={true}
          keepAudioSession={true}
          videoStabilizationMode={RNCamera.Constants.VideoStabilization['auto']}
          defaultVideoQuality={RNCamera.Constants.VideoQuality['1080p']}
          onDoubleTap={() => {
            this.state.type === RNCamera.Constants.Type.back
              ? this.setState({type: RNCamera.Constants.Type.front})
              : this.setState({type: RNCamera.Constants.Type.back});
          }}
        />
        <View style={styles.buttonContainer}>
          <Pressable
            style={styles.button}
            onPress={this.takePicture.bind(this)}
            onLongPress={this.recordVideo.bind(this)}></Pressable>
        </View>
      </View>
    );
  }

  render() {
    return this.state.uri === null ? (
      this.renderCamera()
    ) : (
      <CreatePost
        uri={this.state.uri}
        base64={this.state.base64 as string}
        onCancel={() => this.setState({uri: null, base64: null})}
        onSend={() => postImage(this.state.uri as string, this.state.base64 as string)}
      />
    );
  }

  /**
   * Private method to take a picture
   */
  private takePicture = async (): Promise<void> => {
    if (this.camera) {
      try {
        const options = {
          quality: 0.85,
          base64: true,
          orientation: RNCamera.Constants.Orientation.portrait,
        };
        const data: PictureReturnObject = await this.camera.takePictureAsync(options);
        this.setState({uri: data.uri, base64: data.base64});
      } catch (error: unknown) {
        console.log(error);
      }
    }
  };

  /**
   * Private method to record a video
   */
  private recordVideo = async (): Promise<void> => {
    if (this.camera) {
      try {
        const options = {
          quality: RNCamera.Constants.VideoQuality['1080p'],
          maxDuration: 10,
          orientation: RNCamera.Constants.Orientation.portrait,
        };
        const data: VideoReturnObject = await this.camera.recordAsync(options);
        // this.setState({uri: data.uri});
      } catch (error: unknown) {
        console.log(error);
      }
    }
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
  camera: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  buttonContainer: {
    flex: 0,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0)',
  },
  button: {
    width: 80,
    height: 80,
    borderRadius: 100,
    backgroundColor: 'rgba(0, 0, 0, 0)',
    padding: 10,
    borderWidth: 4,
    borderColor: 'white',
  },
});
