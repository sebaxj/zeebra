import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  TextInput,
  KeyboardAvoidingView,
  SafeAreaView,
  Image,
  Alert,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { AxiosError } from 'axios';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import parsePhoneNumber, { PhoneNumber } from 'libphonenumber-js';
import * as Keychain from 'react-native-keychain';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { signup } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';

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

interface LoginScreenProps {
  isLogin: boolean;
  setIsLogin: (isLogin: boolean) => void;
}

function header(props: LoginScreenProps): JSX.Element {
  const { isLogin, setIsLogin } = props;
  return isLogin ? (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Image style={styles.icon} source={require('../assets/zeebra-large.png')} />
      <View style={{ flexDirection: 'row', marginBottom: verticalScale(10) }}>
        <TouchableOpacity style={{ ...styles.contextSwitch, borderBottomColor: '#EC555E' }}>
          <Text
            style={{
              color: '#EC555E',
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              textAlign: 'center',
            }}
          >
            Login
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ ...styles.contextSwitch, borderBottomColor: '#DEDEDE' }}
          onPress={() => {
            RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
            setIsLogin(false);
          }}
        >
          <Text
            style={{
              color: '#A9A9A9',
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              textAlign: 'center',
            }}
          >
            Sign Up
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  ) : (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Image style={styles.icon} source={require('../assets/zeebra-large.png')} />
      <View style={{ flexDirection: 'row', marginBottom: verticalScale(10) }}>
        <TouchableOpacity
          style={{
            ...styles.contextSwitch,
            borderBottomColor: '#DEDEDE',
          }}
          onPress={() => {
            RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
            setIsLogin(true);
          }}
        >
          <Text
            style={{
              color: '#A9A9A9',
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              textAlign: 'center',
            }}
          >
            Login
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            ...styles.contextSwitch,
            borderBottomColor: '#EC555E',
          }}
          onPress={() => setIsLogin(false)}
        >
          <Text
            style={{
              color: '#EC555E',
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              textAlign: 'center',
            }}
          >
            Sign Up
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function LoginScreen(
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
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior="position">
          {header({ isLogin, setIsLogin })}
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
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

function SignUpScreen(props: LoginScreenProps): JSX.Element {
  // track sign-in credentials
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [error, setError] = React.useState('');
  const navigation = useNavigation();
  const { isLogin, setIsLogin } = props;
  const [loading, setLoading] = React.useState(false);
  const passwordRef = React.useRef<TextInput>(null);
  const confirmPasswordRef = React.useRef<TextInput>(null);
  const firstNameRef = React.useRef<TextInput>(null);
  const lastNameRef = React.useRef<TextInput>(null);
  const phoneRef = React.useRef<TextInput>(null);

  const errorMessageBox = () => {
    return error ? (
      <View style={styles.error}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    ) : null;
  };

  // check if username is valid
  React.useEffect(() => {
    if (username.length > 0) {
      // TODO: query api to check if username is valid
    }
  }, [username]);

  if (loading) {
    return <Loading />;
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior="position">
          {header({ isLogin, setIsLogin })}
          {errorMessageBox()}
          <View style={styles.content}>
            <View style={styles.inputContainer}>
              <TextInput
                placeholder="username"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                textContentType="username"
                autoCapitalize="none"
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
                textContentType="newPassword"
                passwordRules="minlength: 8; required: lower; required: upper; required: digit; required: special;"
                autoCapitalize="none"
                onChangeText={(newText) => setPassword(newText)}
                value={password}
                secureTextEntry
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
                enablesReturnKeyAutomatically
                returnKeyType="next"
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
              />
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                ref={confirmPasswordRef}
                placeholder="confirm password"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="none"
                onChangeText={(newText) => setConfirmPassword(newText)}
                value={confirmPassword}
                secureTextEntry
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
                enablesReturnKeyAutomatically
                returnKeyType="next"
                onSubmitEditing={() => firstNameRef.current?.focus()}
                onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
              />
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                ref={firstNameRef}
                placeholder="First Name"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="words"
                textContentType="givenName"
                autoComplete="given-name"
                onChangeText={(newText) => setFirstName(newText)}
                value={firstName}
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
                enablesReturnKeyAutomatically
                returnKeyType="next"
                onSubmitEditing={() => lastNameRef.current?.focus()}
                onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
              />
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                ref={lastNameRef}
                placeholder="Last Name"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                autoCapitalize="words"
                autoComplete="family-name"
                onChangeText={(newText) => setLastName(newText)}
                value={lastName}
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
                enablesReturnKeyAutomatically
                returnKeyType="next"
                onSubmitEditing={() => phoneRef.current?.focus()}
                onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
              />
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                ref={phoneRef}
                placeholder="1 (555) 555-5555"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                autoComplete="tel"
                onChangeText={(newText) => setPhoneNumber(newText)}
                value={phoneNumber}
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
                enablesReturnKeyAutomatically
                returnKeyType="done"
                onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
              />
            </View>
            <TouchableOpacity
              onPress={async () => {
                const trimmedUsername = username.trim();
                const trimmedPassword = password.trim();
                const trimmedConfirmPassword = confirmPassword.trim();
                const trimmedFirstName = firstName.trim();
                const trimmedLastName = lastName.trim();
                const trimmedPhoneNumber = phoneNumber.trim();

                try {
                  // check that all fields are filled out
                  if (
                    !(
                      trimmedUsername &&
                      trimmedPassword &&
                      trimmedConfirmPassword &&
                      trimmedFirstName &&
                      trimmedLastName &&
                      trimmedPhoneNumber
                    )
                  ) {
                    setError('All fields must be filled out');
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // check that passwords match
                  if (trimmedPassword !== trimmedConfirmPassword) {
                    setError('Passwords do not match');
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // check password against regex
                  if (
                    !/(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})/.test(
                      trimmedPassword,
                    )
                  ) {
                    setError(
                      'Password is not strong enough. Password must contain at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
                    );
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // check that username is valid
                  if (!trimmedUsername.match(/^[a-zA-Z0-9]+$/)) {
                    setError('Username must be alphanumeric');
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // check that first name is valid
                  if (!trimmedFirstName.match(/^[a-zA-Z]+$/)) {
                    setError('First name must be alphabetic');
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // check that first name is valid
                  if (!trimmedLastName.match(/^[a-zA-Z]+$/)) {
                    setError('Last name must be alphabetic');
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // check that phone number is between 10 and 18 digits, and only contains numbers, spaces, dashes, and parentheses
                  if (!trimmedPhoneNumber.match(/^[0-9\-\(\)\s]{10,18}$/)) {
                    setError('Phone number must be valid');
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // parse phone number
                  const parsedPhoneNumber: PhoneNumber | undefined = parsePhoneNumber(
                    trimmedPhoneNumber,
                    'US',
                  );

                  if (!parsedPhoneNumber) {
                    setError('Phone number must be valid');
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    return;
                  }

                  // sign up user
                  setLoading(true);
                  const tempToken = await signup({
                    username: trimmedUsername,
                    password: trimmedPassword,
                    firstName: trimmedFirstName,
                    lastName: trimmedLastName,
                    phoneCountryCode: `+${parsedPhoneNumber.countryCallingCode}`,
                    phoneNumber: parsedPhoneNumber.nationalNumber,
                  });

                  // save credentials in keychain
                  Alert.alert(
                    'Would you like to save this password for a faster login in the future?',
                    'You may change your decision at any time.',
                    [
                      {
                        text: 'Not Now',
                        style: 'cancel',
                      },
                      {
                        text: 'OK',
                        onPress: async () => {
                          await Keychain.setGenericPassword(trimmedUsername, trimmedPassword, {
                            service: 'com.zeebra.app',
                            accessControl:
                              Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
                            accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED,
                          });
                        },
                      },
                    ],
                  );

                  // navigate to sms verification screen
                  navigation.navigate('SmsCodeScreen', { tempToken });
                } catch (err: unknown) {
                  // TODO: enable logging
                  if (typeof err === 'string') {
                    setError(`${err}`);
                  } else {
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                    setError(`${(err as AxiosError).message}`);
                  }
                } finally {
                  setLoading(false);
                }
              }}
            >
              <View style={styles.buttonContainer}>
                <Text
                  style={{
                    color: 'white',
                    fontSize: scaleFont(17),
                    fontFamily: 'SpaceGrotesk-Bold',
                  }}
                >
                  Sign Up
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

export default function Login(): JSX.Element {
  const [isLogin, setIsLogin] = React.useState(true);
  const { signIn } = useAuth();

  return isLogin ? (
    <LoginScreen isLogin={isLogin} setIsLogin={setIsLogin} signIn={signIn} />
  ) : (
    <SignUpScreen isLogin={isLogin} setIsLogin={setIsLogin} />
  );
}
