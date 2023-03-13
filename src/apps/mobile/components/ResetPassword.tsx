import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AxiosError } from 'axios';
import React from 'react';
import {
  KeyboardAvoidingView,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { resetPassword } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    marginHorizontal: horizontalScale(40),
  },
  textInputContainer: {
    borderWidth: moderateScale(2),
    borderRadius: moderateScale(6),
    paddingHorizontal: horizontalScale(2),
    paddingVertical: verticalScale(2),
    borderColor: '#DEDEDE',
    marginVertical: verticalScale(3),
    height: verticalScale(30),
    justifyContent: 'center',
  },
  textInput: {
    marginHorizontal: horizontalScale(2),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  header: {
    fontSize: scaleFont(17),
    textAlign: 'center',
    marginBottom: verticalScale(20),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  error: {
    color: 'red',
    textAlign: 'center',
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  button: {
    backgroundColor: '#EC555E',
    paddingHorizontal: horizontalScale(2),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(6),
    marginVertical: verticalScale(10),
    height: verticalScale(30),
    justifyContent: 'center',
    alignItems: 'center',
  },
});

type ResetPasswordProps = NativeStackScreenProps<
  NavigationTypes.LoginStackParamList,
  'ResetPassword'
>;

function ResetPassword(props: ResetPasswordProps): JSX.Element {
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [code, setCode] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const { navigation } = props;

  if (loading) {
    return <Loading />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior="position">
        <Text style={styles.header}>
          Enter the code you received in via SMS and set a new password.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.textInputContainer}>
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
            style={styles.textInput}
          />
        </View>
        <View style={styles.textInputContainer}>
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
            style={styles.textInput}
          />
        </View>
        <View style={{ ...styles.textInputContainer, marginTop: verticalScale(20) }}>
          <TextInput
            placeholder="code"
            placeholderTextColor="#A6A6A6"
            spellCheck={false}
            autoCorrect={false}
            autoComplete="sms-otp"
            autoCapitalize="none"
            onChangeText={(newText) => setCode(newText)}
            value={code}
            blurOnSubmit
            style={styles.textInput}
            returnKeyType="go"
            onSubmitEditing={() => {
              // check that all fields are filled out
              if (!(password && confirmPassword && code)) {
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

              // send request to reset password
              setLoading(true);
              resetPassword(code, password)
                .then((response: ApiResponse) => {
                  if (response.error) {
                    setError(response.error);
                    setLoading(false);
                    return;
                  }
                  setLoading(false);
                  navigation.navigate('Login');
                })
                .catch((err: unknown) => {
                  // TODO: enable logging
                  console.log(err);
                  if (typeof err === 'string') {
                    setError(`${err}`);
                  } else {
                    setError(`${(err as AxiosError).response?.data}`);
                  }
                  setLoading(false);
                });
            }}
          />
        </View>
        <TouchableOpacity
          onPress={() => {
            // check that all fields are filled out
            if (!(password && confirmPassword && code)) {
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

            // send request to reset password
            setLoading(true);
            resetPassword(code, password)
              .then((response: ApiResponse) => {
                if (response.error) {
                  setError(response.error);
                  setLoading(false);
                  return;
                }
                setLoading(false);
                navigation.navigate('Login');
              })
              .catch((err: unknown) => {
                // TODO: enable logging
                console.log(err);
                if (typeof err === 'string') {
                  setError(`${err}`);
                } else {
                  setError(`${(err as AxiosError).response?.data}`);
                }
                setLoading(false);
              });
          }}
        >
          <View style={styles.button}>
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: scaleFont(17),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            >
              Reset Password
            </Text>
          </View>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default ResetPassword;
