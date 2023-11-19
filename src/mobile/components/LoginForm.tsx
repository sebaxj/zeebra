import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, TextInput, Alert } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import * as Keychain from 'react-native-keychain';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import { useLoginMutation } from '../redux/features/apiSlice';
import Button from './Button';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  content: {
    width: horizontalScale(200),
  },
  inputContainer: {
    borderWidth: horizontalScale(2),
    borderRadius: moderateScale(6),
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    borderColor: '#DEDEDE',
    marginVertical: verticalScale(6),
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  passwordInput: {
    flex: 1,
  },
  icon: {
    width: horizontalScale(150),
    height: horizontalScale(150),
    marginBottom: verticalScale(20),
  },
  forgotPasswordButton: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(8),
  },
  forgotPasswordText: {
    color: '#0040DD',
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Light',
  },
  fingerprintIcon: {
    backgroundColor: '#F8F8FF',
    margin: horizontalScale(1),
  },
});

type LoginFormProps = NativeStackScreenProps<NavigationTypes.AuthenticationStackParamList, 'Login'>;

/**
 * Login form component
 */
export default function LoginForm(props: LoginFormProps): JSX.Element {
  // track login credentials
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const passwordRef = React.useRef<TextInput>(null);
  const usernameRef = React.useRef<TextInput>(null);
  const { navigation } = props;
  const [login] = useLoginMutation({ fixedCacheKey: 'authorization-login' });

  // attempt to get credentials from keychain on component mount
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
          } else {
            // initialize focus on username
            usernameRef.current?.focus();
          }
        });
      })
      .catch((error: unknown) => {
        Alert.alert('Oops, our bad...', JSON.stringify(error));
      });
  }, []);

  return (
    <View style={styles.content}>
      <TextInput
        ref={usernameRef}
        placeholder="username"
        placeholderTextColor="#AAAABB"
        spellCheck={false}
        autoCorrect={false}
        autoCapitalize="none"
        textContentType="username"
        onChangeText={(newText) => setUsername(newText)}
        value={username}
        blurOnSubmit
        style={styles.inputContainer}
        enablesReturnKeyAutomatically
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
      />
      <View style={{ ...styles.inputContainer, ...styles.passwordContainer }}>
        <TextInput
          ref={passwordRef}
          placeholder="password"
          placeholderTextColor="#AAAABB"
          spellCheck={false}
          autoCorrect={false}
          autoCapitalize="none"
          textContentType="password"
          onChangeText={(newText) => setPassword(newText)}
          style={styles.passwordInput}
          value={password}
          secureTextEntry
          blurOnSubmit
          enablesReturnKeyAutomatically
          returnKeyType="go"
          onSubmitEditing={() => {
            if (username.trim().length > 0 && password.trim().length > 0) {
              login({ username: username.trim(), password: password.trim() })
                .unwrap()
                .catch((err: unknown) => {
                  Alert.alert('Oops, our bad...', JSON.stringify(err));
                });
            }
          }}
          onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
        />
        <MaterialIcons
          name="fingerprint"
          color="#2E2C2F"
          size={verticalScale(16)}
          style={styles.fingerprintIcon}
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
                  accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
                }).then((credentials) => {
                  if (credentials) {
                    setUsername(credentials.username);
                    setPassword(credentials.password);
                  } else {
                    // initialize focus on username
                    usernameRef.current?.focus();
                  }
                });
              })
              .catch((err: unknown) => {
                Alert.alert('Oops, our bad...', JSON.stringify(err));
              });
          }}
        />
      </View>
      <TouchableOpacity
        style={styles.forgotPasswordButton}
        onPress={() => navigation.navigate('ForgotPassword')}
      >
        <Text style={styles.forgotPasswordText}>Forgot your password?</Text>
      </TouchableOpacity>
      <Button
        onPress={() => login({ username: username.trim(), password: password.trim() })}
        text="Login"
        active={username.trim().length > 0 && password.trim().length > 0}
      />
    </View>
  );
}
