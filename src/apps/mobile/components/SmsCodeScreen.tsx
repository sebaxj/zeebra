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
} from 'react-native';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { useAuth } from '../auth/AuthProvider';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const CODE_LENGTH = 6;

const styles = StyleSheet.create({
  container: {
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
    paddingHorizontal: horizontalScale(12),
    paddingVertical: verticalScale(12),
  },
  inputContainerFocused: {
    borderColor: '#EC555E',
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
    fontSize: scaleFont(24),
    marginBottom: verticalScale(20),
    fontFamily: 'SpaceGrotesk-Bold',
  },
  footer: {
    fontSize: scaleFont(16),
    marginTop: verticalScale(12),
    color: '#0000FF',
    fontFamily: 'SpaceGrotesk-Light',
  },
});

type SmsCodeScreenProps = NativeStackScreenProps<
  NavigationTypes.AuthorizationStackParamList,
  'SmsCodeScreen'
>;

function SmsCodeScreen(props: SmsCodeScreenProps): JSX.Element {
  const [code, setCode] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const ref = React.useRef<TextInput>(null);
  const [containerIsFocused, setContainerIsFocused] = React.useState(false);
  const codeDigitsArray = new Array(CODE_LENGTH).fill(0);
  const {
    route: {
      params: { tempToken },
    },
    navigation,
  } = props;
  const auth = useAuth();

  // automatically submit the code when it's filled
  React.useEffect(() => {
    if (code.length === CODE_LENGTH) {
      setLoading(true);
      auth
        .verify(code, tempToken)
        .catch((error: unknown) => {
          // TODO: enable logging
          console.log(error);
          navigation.navigate('Login');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [auth, code, tempToken]);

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

  if (loading) {
    <Loading />;
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F8F8FF' }}>
        <KeyboardAvoidingView style={styles.container} behavior="height">
          <Text style={styles.header}>Enter your SMS code here:</Text>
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
          <TouchableOpacity>
            <Text style={styles.footer}>Resend code?</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

export default SmsCodeScreen;
