import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  TextInput,
  KeyboardAvoidingView,
  SafeAreaView,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import * as Keychain from 'react-native-keychain';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F8FF',
  },
  error: {
    backgroundColor: '#FF0000',
    borderRadius: moderateScale(5),
    paddingHorizontal: horizontalScale(10),
    paddingVertical: verticalScale(5),
    marginBottom: verticalScale(10),
  },
  errorText: {
    color: '#F8F8FF',
    textAlign: 'center',
    fontSize: scaleFont(16),
  },
  contextSwitch: {
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    marginHorizontal: horizontalScale(10),
    marginVertical: verticalScale(10),
    borderBottomWidth: horizontalScale(2),
    width: horizontalScale(80),
  },
  inputContainer: {
    borderWidth: horizontalScale(2),
    borderRadius: moderateScale(6),
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    borderColor: '#DEDEDE',
    marginVertical: verticalScale(6),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  buttonContainer: {
    backgroundColor: '#EC555E',
    paddingHorizontal: horizontalScale(3),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(6),
    marginVertical: verticalScale(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    width: horizontalScale(150),
    height: horizontalScale(150),
    marginBottom: verticalScale(20),
  },
  content: {
    width: horizontalScale(200),
  },
});

export default function LoginForm(
  props: LoginScreenProps & { signIn: (username: string, password: string) => Promise<void> },
): JSX.Element {
  // track login credentials
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const passwordRef = React.useRef<TextInput>(null);

  const { isLogin, setIsLogin, signIn } = props;
  const navigation = useNavigation();

  // attempt to get credentials from keychain
  React.useEffect(() => {
    let authenticationPrompt;
    Keychain.getSupportedBiometryType()
      .then((biometryType: Keychain.BIOMETRY_TYPE | null) => {
        if (biometryType === Keychain.BIOMETRY_TYPE.TOUCH_ID) {
          authenticationPrompt = 'Use Touch ID to login to Zeebra';
        } else if (biometryType === Keychain.BIOMETRY_TYPE.FINGERPRINT) {
          authenticationPrompt = 'Use Fingerprint to login to Zeebra';
        } else if (biometryType === Keychain.BIOMETRY_TYPE.FACE_ID) {
          authenticationPrompt = 'Use Face ID to login to Zeebra';
        } else {
          authenticationPrompt = 'Use device passcode to login to Zeebra';
        }
        Keychain.getGenericPassword({
          service: 'com.zeebra.app',
          authenticationPrompt: {
            title: authenticationPrompt,
          },
          accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
        }).then((credentials) => {
          if (credentials) {
            setUsername(credentials.username);
            setPassword(credentials.password);
          }
        });
      })
      .catch((error: unknown) => {
        console.log(error);
      });
  }, []);

  return (
          <View style={styles.content}>
            <View style={styles.inputContainer}>
              <TextInput
                placeholder="username"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="none"
                textContentType="username"
                onChangeText={(newText) => setUsername(newText)}
                value={username}
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
                enablesReturnKeyAutomatically
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
              />
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                ref={passwordRef}
                placeholder="password"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="none"
                textContentType="password"
                onChangeText={(newText) => setPassword(newText)}
                value={password}
                secureTextEntry
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                  flex: 1,
                }}
                enablesReturnKeyAutomatically
                returnKeyType="go"
                onSubmitEditing={() => signIn(username.trim(), password.trim())}
                onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
              />
              <MaterialIcons
                name="fingerprint"
                color="#2E2C2F"
                size={verticalScale(16)}
                style={{
                  backgroundColor: '#F8F8FF',
                  margin: horizontalScale(1),
                }}
                onPress={() => {
                  let authenticationPrompt;
                  Keychain.getSupportedBiometryType()
                    .then((biometryType: Keychain.BIOMETRY_TYPE | null) => {
                      if (biometryType === Keychain.BIOMETRY_TYPE.TOUCH_ID) {
                        authenticationPrompt = 'Use Touch ID to login to Zeebra';
                      } else if (biometryType === Keychain.BIOMETRY_TYPE.FINGERPRINT) {
                        authenticationPrompt = 'Use Fingerprint to login to Zeebra';
                      } else if (biometryType === Keychain.BIOMETRY_TYPE.FACE_ID) {
                        authenticationPrompt = 'Use Face ID to login to Zeebra';
                      } else {
                        authenticationPrompt = 'Use device passcode to login to Zeebra';
                      }
                      Keychain.getGenericPassword({
                        service: 'com.zeebra.app',
                        authenticationPrompt: {
                          title: authenticationPrompt,
                        },
                        accessControl:
                          Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
                      }).then((credentials) => {
                        if (credentials) {
                          setUsername(credentials.username);
                          setPassword(credentials.password);
                        }
                      });
                    })
                    .catch((error: unknown) => {
                      console.log(error);
                    });
                }}
              />
            </View>
            <TouchableOpacity
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                marginVertical: verticalScale(2),
              }}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text
                style={{
                  color: 'blue',
                  fontSize: scaleFont(13),
                  fontFamily: 'SpaceGrotesk-Light',
                }}
              >
                Forgot your password?
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => signIn(username.trim(), password.trim())}>
              <View style={styles.buttonContainer}>
                <Text
                  style={{
                    color: 'white',
                    fontSize: scaleFont(17),
                    fontFamily: 'SpaceGrotesk-Bold',
                  }}
                >
                  Login
                </Text>
              </View>
            </TouchableOpacity>
          </View>
  );
}
