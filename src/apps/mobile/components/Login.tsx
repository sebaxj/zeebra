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
} from 'react-native';
import { AxiosError } from 'axios';
import { useNavigation } from '@react-navigation/native';
import { signup } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: horizontalScale(8),
  },
  error: {
    backgroundColor: '#FF0000',
    borderRadius: moderateScale(5),
    paddingHorizontal: horizontalScale(10),
    paddingVertical: verticalScale(5),
    marginBottom: verticalScale(10),
  },
  errorText: {
    color: 'white',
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
    justifyContent: 'center',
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
});

interface LoginScreenProps {
  isLogin: boolean;
  setIsLogin: (isLogin: boolean) => void;
}

function header(props: LoginScreenProps): JSX.Element {
  const { isLogin, setIsLogin } = props;
  return isLogin ? (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Image style={styles.icon} source={require('../assets/zeebra.png')} />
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
          onPress={() => setIsLogin(false)}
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
      <Image style={styles.icon} source={require('../assets/zeebra.png')} />
      <View style={{ flexDirection: 'row', marginBottom: verticalScale(10) }}>
        <TouchableOpacity
          style={{
            ...styles.contextSwitch,
            borderBottomColor: '#DEDEDE',
          }}
          onPress={() => setIsLogin(true)}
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

  const { isLogin, setIsLogin, signIn } = props;
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior="position">
        {header({ isLogin, setIsLogin })}
        <View>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="username"
              placeholderTextColor="#A6A6A6"
              spellCheck={false}
              autoCorrect={false}
              autoCapitalize="none"
              autoComplete="username"
              textContentType="username"
              onChangeText={(newText) => setUsername(newText)}
              value={username}
              blurOnSubmit
              style={{
                fontSize: scaleFont(15),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            />
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="password"
              placeholderTextColor="#A6A6A6"
              spellCheck={false}
              autoCorrect={false}
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              onChangeText={(newText) => setPassword(newText)}
              value={password}
              secureTextEntry
              blurOnSubmit
              style={{
                fontSize: scaleFont(15),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
              returnKeyType="go"
              onSubmitEditing={() => signIn(username, password)}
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
              style={{ color: 'blue', fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}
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
  );
}

function SignUpScreen(props: LoginScreenProps): JSX.Element {
  // track sign-in credentials
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [phoneCountryCode, setPhoneCountryCode] = React.useState('');
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [error, setError] = React.useState('');
  const navigation = useNavigation();
  const { isLogin, setIsLogin } = props;
  const [loading, setLoading] = React.useState(false);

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
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior="position">
        {header({ isLogin, setIsLogin })}
        {errorMessageBox()}
        <View>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="username"
              placeholderTextColor="#A6A6A6"
              spellCheck={false}
              autoCorrect={false}
              autoComplete="username-new"
              autoCapitalize="none"
              textContentType="username"
              onChangeText={(newText) => setUsername(newText)}
              value={username}
              blurOnSubmit
              style={{
                fontSize: scaleFont(15),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            />
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="password"
              placeholderTextColor="#A6A6A6"
              spellCheck={false}
              autoCorrect={false}
              autoComplete="password-new"
              autoCapitalize="none"
              textContentType="newPassword"
              onChangeText={(newText) => setPassword(newText)}
              value={password}
              secureTextEntry
              blurOnSubmit
              style={{
                fontSize: scaleFont(15),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            />
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="confirm password"
              placeholderTextColor="#A6A6A6"
              spellCheck={false}
              autoCorrect={false}
              autoComplete="password-new"
              autoCapitalize="none"
              textContentType="newPassword"
              onChangeText={(newText) => setConfirmPassword(newText)}
              value={confirmPassword}
              secureTextEntry
              blurOnSubmit
              style={{
                fontSize: scaleFont(15),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            />
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="First Name"
              placeholderTextColor="#A6A6A6"
              spellCheck={false}
              autoCorrect={false}
              autoCapitalize="words"
              textContentType="givenName"
              autoComplete="name-given"
              onChangeText={(newText) => setFirstName(newText)}
              value={firstName}
              blurOnSubmit
              style={{
                fontSize: scaleFont(15),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            />
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="Last Name"
              placeholderTextColor="#A6A6A6"
              spellCheck={false}
              autoCorrect={false}
              autoCapitalize="words"
              textContentType="familyName"
              autoComplete="name-family"
              onChangeText={(newText) => setLastName(newText)}
              value={lastName}
              blurOnSubmit
              style={{
                fontSize: scaleFont(15),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            />
          </View>
          <View style={{ flexDirection: 'row' }}>
            <View
              style={{
                ...styles.inputContainer,
                width: horizontalScale(40),
                marginRight: horizontalScale(5),
              }}
            >
              <TextInput
                placeholder="+1"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                onChangeText={(newText) => setPhoneCountryCode(newText)}
                value={phoneCountryCode}
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
              />
            </View>
            <View style={{ ...styles.inputContainer, flex: 1 }}>
              <TextInput
                placeholder="8888888888"
                placeholderTextColor="#A6A6A6"
                spellCheck={false}
                autoCorrect={false}
                autoComplete="tel"
                textContentType="telephoneNumber"
                onChangeText={(newText) => setPhoneNumber(newText)}
                value={phoneNumber}
                blurOnSubmit
                style={{
                  fontSize: scaleFont(15),
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
              />
            </View>
          </View>
          <TouchableOpacity
            onPress={async () => {
              const trimmedUsername = username.trim();
              const trimmedPassword = password.trim();
              const trimmedConfirmPassword = confirmPassword.trim();
              const trimmedFirstName = firstName.trim();
              const trimmedLastName = lastName.trim();
              const trimmedPhoneCountryCode = phoneCountryCode.trim();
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
                    trimmedPhoneCountryCode &&
                    trimmedPhoneNumber
                  )
                ) {
                  setError('All fields must be filled out');
                  return;
                }

                // check that passwords match
                if (trimmedPassword !== trimmedConfirmPassword) {
                  setError('Passwords do not match');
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
                  return;
                }

                // check that username is valid
                if (!trimmedUsername.match(/^[a-zA-Z0-9]+$/)) {
                  setError('Username must be alphanumeric');
                  return;
                }

                // check that first name is valid
                if (!trimmedFirstName.match(/^[a-zA-Z]+$/)) {
                  setError('First name must be alphabetic');
                  return;
                }

                // check that first name is valid
                if (!trimmedLastName.match(/^[a-zA-Z]+$/)) {
                  setError('Last name must be alphabetic');
                  return;
                }

                // check that phone country code is valid
                if (!trimmedPhoneCountryCode.match(/^\+[0-9]+$/)) {
                  setError("Phone country code must be in the form '+' followed by 1-3 digits");
                  return;
                }

                // check that phone number is valid 10 digits a no dashes
                if (!trimmedPhoneNumber.match(/^[0-9]{10}$/)) {
                  setError("Phone number must be in the form 'xxxxxxxxxx'");
                  return;
                }

                // sign up user
                setLoading(true);
                const tempToken = await signup({
                  username: trimmedUsername,
                  password: trimmedPassword,
                  firstName: trimmedFirstName,
                  lastName: trimmedLastName,
                  phoneCountryCode: trimmedPhoneCountryCode,
                  phoneNumber: trimmedPhoneNumber,
                });

                // navigate to sms verification screen
                navigation.navigate('SmsCodeScreen', { tempToken });
              } catch (err: unknown) {
                // TODO: enable logging
                if (typeof err === 'string') {
                  setError(`${err}`);
                } else {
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
