import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  View,
  Alert,
} from 'react-native';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {
  useSubmitPhoneCodeMutation,
  useVerifyPhoneNumberMutation,
} from '../redux/features/apiSlice';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import { useAppSelector } from '../redux/hooks';
import { RegistrationState } from '../redux/features/registrationSlice';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

// number of digits in the code
const CODE_LENGTH = 6;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputsContainer: {
    width: '60%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inputContainer: {
    borderColor: '#DEDEDE',
    borderWidth: horizontalScale(2),
    borderRadius: moderateScale(4),
    paddingHorizontal: horizontalScale(13),
    paddingVertical: verticalScale(13),
  },
  inputContainerFocused: {
    borderColor: '#B6465F',
  },
  inputText: {
    fontSize: scaleFont(24),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  hiddenCodeInput: {
    position: 'absolute',
    height: 0,
    width: 0,
    opacity: 0,
    fontFamily: 'SpaceGrotesk-Regular',
  },
  header: {
    fontSize: scaleFont(17),
    marginBottom: verticalScale(24),
    fontFamily: 'SpaceGrotesk-Bold',
    textAlign: 'center',
  },
  footer: {
    fontSize: scaleFont(13),
    marginTop: verticalScale(13),
    color: '#0040DD',
    fontFamily: 'SpaceGrotesk-Light',
  },
});

type SmsCodeScreenProps = NativeStackScreenProps<
  NavigationTypes.AuthenticationStackParamList,
  'SmsCodeScreen'
>;

/**
 * Component for entering a SMS phone verification code.
 */
export default function SmsCodeScreen(props: SmsCodeScreenProps): JSX.Element {
  const [code, setCode] = React.useState<string>('');
  const ref = React.useRef<TextInput>(null);
  const [containerIsFocused, setContainerIsFocused] = React.useState(false);
  const codeDigitsArray = new Array(CODE_LENGTH).fill(0);
  const [submitPhoneCode, { isLoading }] = useSubmitPhoneCodeMutation();
  const { navigation } = props;
  const { phoneNumber, phoneCountryCode }: RegistrationState = useAppSelector(
    (state) => state.registration,
  );
  const [verifyPhoneNumber] = useVerifyPhoneNumberMutation();

  // automatically submit the code when it's filled
  React.useEffect(() => {
    if (code.length === CODE_LENGTH) {
      submitPhoneCode({
        phoneCountryCode: phoneCountryCode as string,
        phoneNumber: phoneNumber as string,
        code,
      })
        .unwrap()
        .then(() => {
          navigation.navigate('Registration');
        })
        .catch((err: unknown) => {
          Alert.alert('Oops, our bad...', JSON.stringify(err), [
            { onPress: () => navigation.navigate('Login') },
          ]);
        });
    }
  }, [code, phoneNumber, phoneCountryCode]);

  // Focus the hidden input when the pressable container is pressed
  const handleOnPress = () => {
    RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
    setContainerIsFocused(true);
    ref?.current?.focus();
  };

  // unfocus the hidden input when the code is submitted
  const handleOnBlur = () => {
    setContainerIsFocused(false);
  };

  // Update the code state when the hidden input changes
  const toDigitInput = (_value: number, idx: number): JSX.Element => {
    const emptyInputChar = ' ';
    const digit = code[idx] || emptyInputChar;

    const isCurrentDigit = idx === code.length;
    const isLastDigit = idx === CODE_LENGTH - 1;
    const isCodeFull = code.length === CODE_LENGTH;

    const isFocused = isCurrentDigit || (isLastDigit && isCodeFull);

    const containerStyle =
      containerIsFocused && isFocused
        ? { ...styles.inputContainer, ...styles.inputContainerFocused }
        : styles.inputContainer;

    return (
      <View key={idx} style={containerStyle}>
        <Text style={styles.inputText}>{digit}</Text>
      </View>
    );
  };

  if (isLoading) {
    <Loading />;
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView style={styles.content} behavior="height">
          <Text style={styles.header}>Enter your SMS verification code here:</Text>
          <View>
            <Pressable style={styles.inputsContainer} onPress={handleOnPress}>
              {codeDigitsArray.map(toDigitInput)}
            </Pressable>
            <TextInput
              ref={ref}
              keyboardType="number-pad"
              maxLength={CODE_LENGTH}
              blurOnSubmit
              onSubmitEditing={handleOnBlur}
              textContentType="oneTimeCode"
              returnKeyType="done"
              onChangeText={(text) => setCode(text)}
              value={code}
              style={styles.hiddenCodeInput}
            />
          </View>
          <TouchableOpacity
            onPress={() =>
              verifyPhoneNumber({
                phoneCountryCode: phoneCountryCode as string,
                phoneNumber: phoneNumber as string,
              })
            }
          >
            <Text style={styles.footer}>Resend code?</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
