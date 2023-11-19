import React from 'react';
import {
  StyleSheet,
  TouchableWithoutFeedback,
  SafeAreaView,
  KeyboardAvoidingView,
  Keyboard,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useLoginMutation, useVerifyPhoneNumberMutation } from '../redux/features/apiSlice';
import { horizontalScale } from '../util/Metrics';
import Loading from './Loading';
import LoginForm from './LoginForm';
import PhoneVerification from './PhoneVerification';
import AuthenticationHeader from './AuthenticationHeader';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F8FF',
  },
  content: {
    width: horizontalScale(200),
  },
});

/**
 * Authentication component wrapper for login and signup forms
 */
export default function Authentication(): JSX.Element {
  const [isLogin, setIsLogin] = React.useState(true);
  const loginMutation = useLoginMutation({
    fixedCacheKey: 'authorization-login',
  });
  const verifyPhoneNumberMutation = useVerifyPhoneNumberMutation({
    fixedCacheKey: 'signup-phone-number-verification',
  });
  const navigation = useNavigation();

  const isLoading = loginMutation[1].isLoading || verifyPhoneNumberMutation[1].isLoading;
  const error = loginMutation[1].error ?? verifyPhoneNumberMutation[1].error;

  // show error alert if error exists
  React.useEffect(() => {
    if (error) {
      Alert.alert('Oops!', JSON.stringify(error));
    }
  }, [error]);

  if (isLoading) return <Loading />;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior="position">
          <AuthenticationHeader isLogin={isLogin} setIsLogin={setIsLogin} />
          {isLogin && <LoginForm />}
          {!isLogin && <PhoneVerification onSuccess={() => navigation.navigate('SmsCodeScreen')} />}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
