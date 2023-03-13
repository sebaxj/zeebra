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
import { requestPasswordReset } from '../api/zeebra.api';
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
    fontSize: scaleFont(14),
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

type ForgotPasswordProps = NativeStackScreenProps<
  NavigationTypes.LoginStackParamList,
  'ForgotPassword'
>;

function ForgotPassword(props: ForgotPasswordProps): JSX.Element {
  const [email, setEmail] = React.useState('');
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
          Enter your username. If it is associated with an account, you will receive a text message
          with a reset code.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.textInputContainer}>
          <TextInput
            placeholder="username"
            placeholderTextColor="#A6A6A6"
            spellCheck={false}
            autoCorrect={false}
            autoComplete="username"
            autoCapitalize="none"
            textContentType="username"
            onChangeText={(newText) => setEmail(newText)}
            value={email}
            blurOnSubmit
            style={styles.textInput}
            returnKeyType="next"
            onSubmitEditing={() => {
              // check that all fields are filled out
              if (!email) {
                setError('All fields must be filled out');
                return;
              }

              setLoading(true);
              requestPasswordReset(email)
                .then(() => {
                  navigation.navigate('ResetPassword');
                })
                .catch((err: AxiosError | string) => {
                  // TODO: enable logging
                  if (typeof err === 'string') {
                    console.log(err);
                  } else {
                    console.log(`${(err as AxiosError).response?.data}`);
                  }
                  navigation.navigate('ResetPassword');
                })
                .finally(() => {
                  setLoading(false);
                });
            }}
          />
        </View>
        <TouchableOpacity
          onPress={() => {
            // check that all fields are filled out
            if (!email) {
              setError('All fields must be filled out');
              return;
            }

            setLoading(true);
            requestPasswordReset(email)
              .then(() => {
                navigation.navigate('ResetPassword');
              })
              .catch((err: AxiosError | string) => {
                // TODO: enable logging
                if (typeof err === 'string') {
                  console.log(err);
                } else {
                  console.log(`${(err as AxiosError).response?.data}`);
                }
                navigation.navigate('ResetPassword');
              })
              .finally(() => {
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

export default ForgotPassword;
