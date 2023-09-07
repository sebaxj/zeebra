import { parsePhoneNumber, PhoneNumber } from 'libphonenumber-js';
import React from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { useVerifyPhoneNumberMutation } from '../redux/features/apiSlice';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Button from './Button';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  inputContainer: {
    borderWidth: horizontalScale(2),
    borderRadius: moderateScale(6),
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    borderColor: '#DEDEDE',
    marginVertical: verticalScale(6),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  container: {
    gap: verticalScale(8),
  },
});

interface PhoneVerificationProps {
  onSuccess: () => void;
}

/**
 * Phone Number verification component for the signup screen.
 */
export default function PhoneVerification(props: PhoneVerificationProps): JSX.Element {
  const { onSuccess } = props;
  const phoneRef = React.useRef<TextInput>(null);
  const [phoneNumber, setPhoneNumber] = React.useState<string>('');
  const [verifyPhoneNumber] = useVerifyPhoneNumberMutation({
    fixedCacheKey: 'signup-phone-number-verification',
  });

  React.useEffect(() => {
    // initialize focus on phoneRef
    phoneRef.current?.focus();
  }, []);

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.inputContainer}
        ref={phoneRef}
        placeholder="1 (555) 555-5555"
        placeholderTextColor="#AAAABB"
        spellCheck={false}
        autoCorrect={false}
        autoComplete="tel"
        onChangeText={(newText) => setPhoneNumber(newText)}
        value={phoneNumber}
        blurOnSubmit
        enablesReturnKeyAutomatically
        returnKeyType="send"
        onFocus={() => RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions)}
        onSubmitEditing={() => {
          try {
            // parse phone number
            const parsedPhoneNumber: PhoneNumber | undefined = parsePhoneNumber(
              phoneNumber.trim(),
              'US',
            );

            if (!parsedPhoneNumber) {
              Alert.alert('Oops!', 'Please enter a valid phone number.');
            }

            // send verification code
            verifyPhoneNumber({
              phoneCountryCode: `+${parsedPhoneNumber.countryCallingCode}`,
              phoneNumber: parsedPhoneNumber.nationalNumber,
            })
              .unwrap()
              .then(() => onSuccess());
          } catch (err: unknown) {
            Alert.alert('Oops!', JSON.stringify(err));
          }
        }}
      />
      <Button
        text="Verify"
        onPress={() => {
          try {
            // parse phone number
            const parsedPhoneNumber: PhoneNumber | undefined = parsePhoneNumber(
              phoneNumber.trim(),
              'US',
            );

            if (!parsedPhoneNumber) {
              Alert.alert('Oops!', 'Please enter a valid phone number.');
            }

            // send verification code
            verifyPhoneNumber({
              phoneCountryCode: `+${parsedPhoneNumber.countryCallingCode}`,
              phoneNumber: parsedPhoneNumber.nationalNumber,
            })
              .unwrap()
              .then(() => onSuccess());
          } catch (err: unknown) {
            Alert.alert('Oops!', JSON.stringify(err));
          }
        }}
        active={phoneNumber.length > 0}
      />
    </View>
  );
}
