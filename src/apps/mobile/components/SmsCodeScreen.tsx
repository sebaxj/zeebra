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
  View,
} from 'react-native';
import { submitVerificationCode } from '../api/zeebra.api';
import { LoginStackParamList } from '../types/cameraStack.types';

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
    borderColor: '#cccccc',
    borderWidth: 2,
    borderRadius: 4,
    padding: 12,
  },
  inputContainerFocused: {
    borderColor: '#EC555E',
  },
  inputText: {
    fontSize: 24,
  },
  hiddenCodeInput: {
    position: 'absolute',
    height: 0,
    width: 0,
    opacity: 0,
  },
  header: {
    fontSize: 24,
    marginBottom: 20,
  },
  footer: {
    fontSize: 16,
    marginTop: 12,
    color: 'blue',
  },
});

type SmsCodeScreenProps = NativeStackScreenProps<LoginStackParamList, 'SmsCodeScreen'>;

function SmsCodeScreen(props: SmsCodeScreenProps): JSX.Element {
  const [code, setCode] = React.useState<string>('');
  const ref = React.useRef<TextInput>(null);
  const [containerIsFocused, setContainerIsFocused] = React.useState(false);
  const codeDigitsArray = new Array(CODE_LENGTH).fill(0);
  const {
    route: {
      params: { tempToken },
    },
    navigation,
  } = props;

  // automatically submit the code when it's filled
  React.useEffect(() => {
    if (code.length === CODE_LENGTH) {
      submitVerificationCode(code, tempToken)
        .then((jwt: string) => {
          console.log(jwt);
          // TODO: add AuthContext
        })
        .catch((error: unknown) => {
          // TODO: enable logging
          console.log(error);
        });
    }
  }, [code, tempToken, navigation]);

  // Focus the hidden input when the pressable container is pressed
  const handleOnPress = () => {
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

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Enter your SMS code here:</Text>
      <KeyboardAvoidingView>
        <Pressable style={styles.inputsContainer} onPress={handleOnPress}>
          {codeDigitsArray.map(toDigitInput)}
        </Pressable>
        <TextInput
          ref={ref}
          autoComplete="sms-otp"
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
      </KeyboardAvoidingView>
      <TouchableOpacity>
        <Text style={styles.footer}>Resend code?</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

export default SmsCodeScreen;
