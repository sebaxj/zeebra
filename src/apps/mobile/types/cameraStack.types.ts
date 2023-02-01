import { TakePictureResponse } from 'react-native-camera';

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type RootStackParamList = {
  Camera: undefined;
  CameraViewer: { data: TakePictureResponse };
  CreatePost: { data: TakePictureResponse };
};

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type LoginStackParamList = {
  Login: { setJwt: (jwt: string | null) => void };
  SmsCodeScreen: { tempToken: string };
  ForgotPassword: undefined;
};
