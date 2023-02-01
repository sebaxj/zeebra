import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, TouchableOpacity, Text, StyleSheet, View, TextInput, KeyboardAvoidingView } from 'react-native';
import { login, signup } from '../api/zeebra.api';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LoginStackParamList } from '../types/cameraStack.types';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 40,
  },
});

type LoginProps = NativeStackScreenProps<LoginStackParamList, 'Login'>;

interface LoginScreenProps {
  setJwt: (jwt: string | null) => void;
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
        style={{ padding: 4, margin: 10, borderBottomColor: '#DEDEDE', borderBottomWidth: 2, width: 80 }}
        onPress={() => setIsLogin(false)}
      >
        <Text style={{ color: '#A9A9A9', fontSize: 20 }}>Sign Up</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <View style={{ flexDirection: 'row', marginBottom: 10 }}>
      <TouchableOpacity
        style={{ padding: 4, margin: 10, borderBottomColor: '#DEDEDE', borderBottomWidth: 2, width: 80 }}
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

function LoginScreen(props: LoginScreenProps): JSX.Element {
  // track login credentials
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');

  const { setJwt } = props;

  return (
    <SafeAreaView style={styles.container}>
      {header(props)}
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
        <TouchableOpacity style={{ justifyContent: 'center', alignItems: 'center', marginVertical: 2 }}>
          <Text style={{ color: 'blue', fontSize: 12 }}>Forgot your password?</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={async () => {
            try {
              // login user
              await login(username, password);

              // get JWT from AsyncStorage
              const jwt: string | null = await AsyncStorage.getItem('jwt');
              if (jwt === null) throw new Error('No JWT found');

              // set JWT
              setJwt(jwt);
            } catch (error: unknown) {
              console.log(error);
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
            <Text style={{ color: 'white', fontSize: 18 }}>Login</Text>
          </View>
        </TouchableOpacity>
      </View>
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
  const { navigation } = props;

  return (
    <SafeAreaView style={styles.container}>
      {header(props)}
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
            } catch (error: unknown) {
              // TODO: enable logging
              console.log(error);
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
    </SafeAreaView>
  );
}

export default function Login(props: LoginProps): JSX.Element {
  const [isLogin, setIsLogin] = React.useState(true);
  const { navigation, route } = props;

  return isLogin ? (
    <LoginScreen isLogin={isLogin} setIsLogin={setIsLogin} setJwt={route.params.setJwt} />
  ) : (
    <SignUpScreen
      isLogin={isLogin}
      setIsLogin={setIsLogin}
      setJwt={route.params.setJwt}
      navigation={navigation}
      route={route}
    />
  );
}
