import React, { PureComponent } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { RNCamera, TakePictureResponse } from 'react-native-camera';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { horizontalScale, moderateScale, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  camera: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  button: {
    width: horizontalScale(80),
    height: verticalScale(80),
    borderRadius: moderateScale(100),
    marginHorizontal: horizontalScale(10),
    marginVertical: verticalScale(10),
    borderWidth: moderateScale(4),
    borderColor: '#FFFFFF',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
});

interface VideoReturnObject {
  uri: string;
  videoOrientation: number;
  deviceOrientation: number;
  codec: string;
  isRecordingInterrupted: boolean;
}

type CameraProps = NativeStackScreenProps<NavigationTypes.CameraStackParamList, 'Camera'>;

export default class Camera extends PureComponent<
  CameraProps,
  {
    type: typeof RNCamera.Constants.Type.back | typeof RNCamera.Constants.Type.front;
  }
> {
  camera: RNCamera | null;

  constructor(props: CameraProps) {
    super(props);
    this.state = {
      type: RNCamera.Constants.Type.back,
    };
  }

  /**
   * Private method to take a picture
   */
  private takePicture = async (): Promise<void> => {
    if (this.camera) {
      const { navigation } = this.props;
      try {
        const options = {
          quality: 0.85,
          base64: true,
          orientation: RNCamera.Constants.Orientation.portrait,
          writeExif: true,
        };
        const data: TakePictureResponse = await this.camera.takePictureAsync(options);
        navigation.navigate('CameraViewer', { data });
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
      } catch (error: unknown) {
        console.log(error);
      }
    }
  };

  render() {
    const { type } = this.state;

    return (
      <View style={styles.container}>
        <RNCamera
          style={styles.camera}
          ref={(ref) => {
            this.camera = ref;
          }}
          type={type}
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
          captureAudio
          keepAudioSession
          videoStabilizationMode={RNCamera.Constants.VideoStabilization.auto}
          defaultVideoQuality={RNCamera.Constants.VideoQuality['1080p']}
          onDoubleTap={() => {
            type === RNCamera.Constants.Type.back
              ? this.setState({ type: RNCamera.Constants.Type.front })
              : this.setState({ type: RNCamera.Constants.Type.back });
          }}
        />
        <View style={styles.buttonContainer}>
          <Pressable
            style={styles.button}
            onPress={this.takePicture.bind(this)}
            onLongPress={this.recordVideo.bind(this)}
          />
        </View>
      </View>
    );
  }
}
