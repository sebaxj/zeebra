import React, { PureComponent } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { RecordResponse, RNCamera, TakePictureResponse } from 'react-native-camera';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { ImagePickerResponse, launchImageLibrary } from 'react-native-image-picker';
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
    width: verticalScale(80),
    height: verticalScale(80),
    borderRadius: verticalScale(40),
    marginHorizontal: horizontalScale(10),
    marginVertical: verticalScale(10),
    borderWidth: moderateScale(4),
    borderColor: '#FFFFFF',
    alignSelf: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    width: '100%',
    position: 'absolute',
    bottom: 0,
    marginBottom: verticalScale(20),
  },
  buttonContainerSection: {
    flex: 1,
    justifyContent: 'center',
  },
});

type CameraProps = NativeStackScreenProps<NavigationTypes.CameraStackParamList, 'Camera'>;

/**
 * Camera component to take pictures/videos, or select pictures/videos from the user's library
 */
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
        const data: TakePictureResponse = await this.camera.takePictureAsync({
          quality: 1,
          base64: true,
          orientation: RNCamera.Constants.Orientation.portrait,
          forceUpOrientation: true,
        });
        navigation.navigate('CreatePost', { data });
      } catch (error: unknown) {
        Alert.alert('Oops, our bad!', JSON.stringify(error));
      }
    }
  };

  /**
   * Private method to record a video
   */
  private recordVideo = async (): Promise<void> => {
    if (this.camera) {
      try {
        const data: RecordResponse = await this.camera.recordAsync({
          quality: RNCamera.Constants.VideoQuality['1080p'],
          maxDuration: 10,
          orientation: RNCamera.Constants.Orientation.portrait,
        });
      } catch (error: unknown) {
        Alert.alert('Oops, our bad!', JSON.stringify(error));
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
            message: 'Enable permission to use your camera',
            buttonPositive: 'Ok',
            buttonNegative: 'Cancel',
          }}
          androidRecordAudioPermissionOptions={{
            title: 'Permission to use audio recording',
            message: 'Enable permission to use your audio',
            buttonPositive: 'Ok',
            buttonNegative: 'Cancel',
          }}
          captureAudio
          keepAudioSession
          videoStabilizationMode={RNCamera.Constants.VideoStabilization.auto}
          defaultVideoQuality={RNCamera.Constants.VideoQuality['1080p']}
          onDoubleTap={
            type === RNCamera.Constants.Type.back
              ? () => this.setState({ type: RNCamera.Constants.Type.front })
              : () => this.setState({ type: RNCamera.Constants.Type.back })
          }
        />
        <View style={styles.buttonContainer}>
          <View style={styles.buttonContainerSection} />
          <View style={styles.buttonContainerSection}>
            <Pressable
              style={styles.button}
              onPress={this.takePicture.bind(this)}
              onLongPress={this.recordVideo.bind(this)}
            />
          </View>
          <View style={styles.buttonContainerSection}>
            <AntDesign
              name="picture"
              size={moderateScale(35)}
              color="#FFFFFF"
              onPress={() => {
                launchImageLibrary(
                  { mediaType: 'photo', quality: 0.8, maxWidth: 1000, maxHeight: 1000 },
                  (response: ImagePickerResponse) => {
                    if (
                      !response.didCancel &&
                      response.assets?.[0].width &&
                      response.assets[0].height &&
                      response.assets[0].uri
                    ) {
                      const { navigation } = this.props;
                      navigation.navigate('CreatePost', {
                        data: {
                          width: response.assets[0].width,
                          height: response.assets[0].height,
                          uri: response.assets[0].uri,
                        },
                      });
                    }
                  },
                );
              }}
            />
          </View>
        </View>
      </View>
    );
  }
}
