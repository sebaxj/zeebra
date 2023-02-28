import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SafeAreaView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { login, signup } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { AxiosError } from 'axios';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 40,
  },
  error: {
    backgroundColor: 'red',
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
  },
  errorText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
  },
});

interface LoginProps {}

interface LoginScreenProps {
  isLogin: boolean;
  setIsLogin: (isLogin: boolean) => void;
}

function header(props: LoginScreenProps): JSX.Element {
  const { isLogin, setIsLogin } = props;
  return isLogin ? (
    <View style={{ flexDirection: 'row', marginBottom: 10 }}>
      <TouchableOpacity
        style={{
          padding: 4,
          margin: 10,
          borderBottomColor: '#EC555E',
          borderBottomWidth: 2,
          width: 80,
        }}
      >
        <Text style={{ color: '#EC555E', fontSize: 20 }}>Login</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={{
          padding: 4,
          margin: 10,
          borderBottomColor: '#DEDEDE',
          borderBottomWidth: 2,
          width: 80,
        }}
        onPress={() => setIsLogin(false)}
      >
        <Text style={{ color: '#A9A9A9', fontSize: 20 }}>Sign Up</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <View style={{ flexDirection: 'row', marginBottom: 10 }}>
      <TouchableOpacity
        style={{
          padding: 4,
          margin: 10,
          borderBottomColor: '#DEDEDE',
          borderBottomWidth: 2,
          width: 80,
        }}
        onPress={() => setIsLogin(true)}
      >
        <Text style={{ color: '#A9A9A9', fontSize: 20 }}>Login</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={{
          padding: 4,
          margin: 10,
          borderBottomColor: '#EC555E',
          borderBottomWidth: 2,
          width: 80,
        }}
        onPress={() => setIsLogin(false)}
      >
        <Text style={{ color: '#EC555E', fontSize: 20 }}>Sign Up</Text>
      </TouchableOpacity>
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
    <KeyboardAvoidingView style={styles.container}>
      {header({ isLogin, setIsLogin })}
      <View style={{ width: 200 }}>
        <KeyboardAvoidingView
          style={{
            borderWidth: 2,
            borderRadius: 6,
            padding: 2,
            borderColor: '#DEDEDE',
            marginVertical: 3,
            height: 30,
            justifyContent: 'center',
          }}
        >
          <TextInput
            placeholder="username"
            spellCheck={false}
            autoCorrect={false}
            autoCapitalize="none"
            textContentType="username"
            onChangeText={(newText) => setUsername(newText)}
            value={username}
            blurOnSubmit
            style={{ marginHorizontal: 2 }}
          />
        </KeyboardAvoidingView>
        <KeyboardAvoidingView
          style={{
            borderWidth: 2,
            borderRadius: 6,
            padding: 2,
            borderColor: '#DEDEDE',
            marginVertical: 3,
            height: 30,
            justifyContent: 'center',
          }}
        >
          <TextInput
            placeholder="password"
            spellCheck={false}
            autoCorrect={false}
            autoCapitalize="none"
            textContentType="password"
            onChangeText={(newText) => setPassword(newText)}
            value={password}
            secureTextEntry
            blurOnSubmit
            style={{ marginHorizontal: 2 }}
          />
        </KeyboardAvoidingView>
        <TouchableOpacity
          style={{ justifyContent: 'center', alignItems: 'center', marginVertical: 2 }}
          onPress={() => navigation.navigate('ForgotPassword')}
        >
          <Text style={{ color: 'blue', fontSize: 12 }}>Forgot your password?</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => signIn(username, password)}>
          <View
            style={{
              backgroundColor: '#EC555E',
              padding: 2,
              borderRadius: 6,
              marginVertical: 10,
              height: 30,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: 'white', fontSize: 18 }}>Login</Text>
          </View>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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

  return (
    <KeyboardAvoidingView style={styles.container}>
      {header({ isLogin, setIsLogin })}
      {errorMessageBox()}
      <View style={{ width: 200 }}>
        <KeyboardAvoidingView
          style={{
            borderWidth: 2,
            borderRadius: 6,
            padding: 2,
            borderColor: '#DEDEDE',
            marginVertical: 3,
            height: 30,
            justifyContent: 'center',
          }}
        >
          <TextInput
            placeholder="username"
            spellCheck={false}
            autoCorrect={false}
            autoComplete="username"
            autoCapitalize="none"
            textContentType="username"
            onChangeText={(newText) => setUsername(newText)}
            value={username}
            blurOnSubmit
            style={{ marginHorizontal: 2 }}
          />
        </KeyboardAvoidingView>
        <KeyboardAvoidingView
          style={{
            borderWidth: 2,
            borderRadius: 6,
            padding: 2,
            borderColor: '#DEDEDE',
            marginVertical: 3,
            height: 30,
            justifyContent: 'center',
          }}
        >
          <TextInput
            placeholder="password"
            spellCheck={false}
            autoCorrect={false}
            autoComplete="password-new"
            autoCapitalize="none"
            textContentType="newPassword"
            onChangeText={(newText) => setPassword(newText)}
            value={password}
            secureTextEntry
            blurOnSubmit
            style={{ marginHorizontal: 2 }}
          />
        </KeyboardAvoidingView>
        <KeyboardAvoidingView
          style={{
            borderWidth: 2,
            borderRadius: 6,
            padding: 2,
            borderColor: '#DEDEDE',
            marginVertical: 3,
            height: 30,
            justifyContent: 'center',
          }}
        >
          <TextInput
            placeholder="confirm password"
            spellCheck={false}
            autoCorrect={false}
            autoComplete="password-new"
            autoCapitalize="none"
            textContentType="newPassword"
            onChangeText={(newText) => setConfirmPassword(newText)}
            value={confirmPassword}
            secureTextEntry
            blurOnSubmit
            style={{ marginHorizontal: 2 }}
          />
        </KeyboardAvoidingView>
        <KeyboardAvoidingView
          style={{
            borderWidth: 2,
            borderRadius: 6,
            padding: 2,
            borderColor: '#DEDEDE',
            marginVertical: 3,
            height: 30,
            justifyContent: 'center',
          }}
        >
          <TextInput
            placeholder="First Name"
            spellCheck={false}
            autoCorrect={false}
            autoCapitalize="words"
            textContentType="givenName"
            autoComplete="name-given"
            onChangeText={(newText) => setFirstName(newText)}
            value={firstName}
            blurOnSubmit
            style={{ marginHorizontal: 2 }}
          />
        </KeyboardAvoidingView>
        <KeyboardAvoidingView
          style={{
            borderWidth: 2,
            borderRadius: 6,
            padding: 2,
            borderColor: '#DEDEDE',
            marginVertical: 3,
            height: 30,
            justifyContent: 'center',
          }}
        >
          <TextInput
            placeholder="Last Name"
            spellCheck={false}
            autoCorrect={false}
            autoCapitalize="words"
            textContentType="familyName"
            autoComplete="name-family"
            onChangeText={(newText) => setLastName(newText)}
            value={lastName}
            blurOnSubmit
            style={{ marginHorizontal: 2 }}
          />
        </KeyboardAvoidingView>
        <View style={{ flexDirection: 'row' }}>
          <KeyboardAvoidingView
            style={{
              borderWidth: 2,
              borderRadius: 6,
              padding: 2,
              borderColor: '#DEDEDE',
              marginVertical: 3,
              height: 30,
              justifyContent: 'center',
              width: 40,
              marginRight: 5,
            }}
          >
            <TextInput
              placeholder="+1"
              spellCheck={false}
              autoCorrect={false}
              onChangeText={(newText) => setPhoneCountryCode(newText)}
              value={phoneCountryCode}
              blurOnSubmit
              style={{ marginHorizontal: 2 }}
            />
          </KeyboardAvoidingView>
          <KeyboardAvoidingView
            style={{
              borderWidth: 2,
              borderRadius: 6,
              padding: 2,
              borderColor: '#DEDEDE',
              marginVertical: 3,
              height: 30,
              justifyContent: 'center',
              flex: 1,
            }}
          >
            <TextInput
              placeholder="(888) 888-8888"
              spellCheck={false}
              autoCorrect={false}
              autoComplete="tel"
              textContentType="telephoneNumber"
              onChangeText={(newText) => setPhoneNumber(newText)}
              value={phoneNumber}
              blurOnSubmit
              style={{ marginHorizontal: 2 }}
            />
          </KeyboardAvoidingView>
        </View>
        <TouchableOpacity
          onPress={async () => {
            try {
              // check that all fields are filled out
              if (
                !(
                  username &&
                  password &&
                  confirmPassword &&
                  firstName &&
                  lastName &&
                  phoneCountryCode &&
                  phoneNumber
                )
              ) {
                setError('All fields must be filled out');
                return;
              }

              // check that passwords match
              if (password !== confirmPassword) {
                setError('Passwords do not match');
                return;
              }

              // check password against regex
              if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})/.test(password)) {
                setError(
                  'Password is not strong enough. Password must contain at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
                );
                return;
              }

              // check that username is valid
              if (!username.match(/^[a-zA-Z0-9]+$/)) {
                setError('Username must be alphanumeric');
                return;
              }

              // check that first name is valid
              if (!firstName.match(/^[a-zA-Z]+$/)) {
                setError('First name must be alphabetic');
                return;
              }

              // check that first name is valid
              if (!lastName.match(/^[a-zA-Z]+$/)) {
                setError('Last name must be alphabetic');
                return;
              }

              // check that phone country code is valid
              if (!phoneCountryCode.match(/^\+[0-9]+$/)) {
                setError("Phone country code must be in the form '+' followed by 1-3 digits");
                return;
              }

              // check that phone number is valid 10 digits a no dashes
              if (!phoneNumber.match(/^[0-9]{10}$/)) {
                setError("Phone number must be in the form 'xxxxxxxxxx'");
                return;
              }

              // sign up user
              const tempToken = await signup({
                username,
                password,
                firstName,
                lastName,
                phoneCountryCode,
                phoneNumber,
              });

              // navigate to sms verification screen
              navigation.navigate('SmsCodeScreen', { tempToken });
            } catch (err: unknown) {
              // TODO: enable logging
              if (typeof err === 'string') {
                setError(`${err}`);
              } else {
                setError(`${(err as AxiosError).response?.data?.error}`);
              }
            }
          }}
        >
          <View
            style={{
              backgroundColor: '#EC555E',
              padding: 2,
              borderRadius: 6,
              marginVertical: 10,
              height: 30,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: 'white', fontSize: 18 }}>Sign Up</Text>
          </View>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

export default function Login(props: LoginProps): JSX.Element {
  const [isLogin, setIsLogin] = React.useState(true);
  const { signIn } = useAuth();

  return isLogin ? (
    <LoginScreen isLogin={isLogin} setIsLogin={setIsLogin} signIn={signIn} />
  ) : (
    <SignUpScreen isLogin={isLogin} setIsLogin={setIsLogin} />
  );
}
