import React, {PureComponent} from 'react';
import {Image, Pressable, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {RNCamera} from 'react-native-camera';
import AntDesign from 'react-native-vector-icons/AntDesign';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Entypo from 'react-native-vector-icons/Entypo';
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

interface Props {}

export default class Camera extends PureComponent<
  Props,
  {
    type: typeof RNCamera.Constants.Type.back | typeof RNCamera.Constants.Type.front;
    uri: string | null;
    base64: string | null;
    readyToSend: boolean;
    text: string;
  }
> {
  camera: any;

  constructor(props: Props) {
    super(props);
    this.state = {
      type: RNCamera.Constants.Type.back,
      uri: null,
      base64: null,
      readyToSend: true,
      text: '',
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

  private renderImage(): JSX.Element {
    return this.state.readyToSend ? (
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
          <Entypo
            name="chevron-thin-left"
            size={25}
            style={{}}
            onPress={() => this.setState({uri: null, base64: null, text: ''})}
          />
          <Text style={{fontWeight: 'bold', fontSize: 18}}>New Post</Text>
          <TouchableOpacity
            style={{}}
            onPress={() => this.postImage(this.state.uri as string, this.state.base64 as string)}>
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
            <Image src={this.state.uri} style={{height: 100, width: 100}} />
            <TextInput
              multiline={true}
              maxLength={360}
              style={{flex: 1, marginLeft: 10}}
              placeholder="Add a caption..."
              onChangeText={text => this.setState({text: text})}
              value={this.state.text}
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
    ) : (
      <SafeAreaView style={styles.imageContainer}>
        <AntDesign
          name="close"
          size={40}
          style={styles.close}
          onPress={() => this.setState({uri: null, base64: null})}
        />
        <Image src={this.state.uri} style={styles.preview} />
        <FontAwesome name="send-o" size={35} style={styles.send} onPress={() => this.setState({readyToSend: true})} />
      </SafeAreaView>
    );
  }

  render() {
    return this.state.uri === null ? this.renderCamera() : this.renderImage();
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

  /**
   * Private method to post the image to the server
   * @param {string} uri
   * @param {string} base64
   */
  private postImage = async (uri: string, base64: string): Promise<void> => {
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
      this.setState({uri: null, base64: null});
    } catch (error: unknown) {
      console.log(error);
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
  preview: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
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
  imageContainer: {
    flex: 1,
    flexDirection: 'column',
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
