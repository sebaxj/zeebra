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
  TouchableWithoutFeedback,
  Keyboard,
  View,
} from 'react-native';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { requestPasswordReset } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: horizontalScale(40),
  },
  textInputContainer: {
    borderWidth: moderateScale(2),
    borderRadius: moderateScale(6),
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    borderColor: '#DEDEDE',
    marginVertical: verticalScale(6),
    justifyContent: 'center',
  },
  textInput: {
    fontFamily: 'SpaceGrotesk-Regular',
    fontSize: scaleFont(15),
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
    paddingHorizontal: horizontalScale(3),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(6),
    marginVertical: verticalScale(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
});

type ForgotPasswordProps = NativeStackScreenProps<
  NavigationTypes.AuthenticationStackParamList,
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
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F8F8FF' }}>
        <KeyboardAvoidingView style={styles.container} behavior="position">
          <Text style={styles.header}>
            Enter your username. If it is associated with an account, you will receive a text
            message with a reset code.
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
                RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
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
                    setError(err);
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                  } else {
                    setError(`${(err as AxiosError).response?.data}`);
                    RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions);
                  }
                })
                .finally(() => {
                  setLoading(false);
                });
            }}
            style={{}}
          >
            <View style={styles.button}>
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: scaleFont(17),
                  fontFamily: 'SpaceGrotesk-Bold',
                }}
              >
                Reset Password
              </Text>
            </View>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

export default ForgotPassword;
