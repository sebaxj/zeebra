import { FetchBaseQueryError } from '@reduxjs/toolkit/dist/query';
import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  Image,
  TouchableWithoutFeedback,
  SafeAreaView,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import { useLoginMutation } from '../redux/features/apiSlice';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F8FF',
  },
  error: {
    backgroundColor: '#FF0000',
    borderRadius: moderateScale(5),
    paddingHorizontal: horizontalScale(10),
    paddingVertical: verticalScale(5),
    marginBottom: verticalScale(10),
  },
  errorText: {
    color: '#F8F8FF',
    textAlign: 'center',
    fontSize: scaleFont(16),
  },
  contextSwitch: {
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    marginHorizontal: horizontalScale(10),
    marginVertical: verticalScale(10),
    borderBottomWidth: horizontalScale(2),
    width: horizontalScale(80),
  },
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
  },
  buttonContainer: {
    backgroundColor: '#EC555E',
    paddingHorizontal: horizontalScale(3),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(6),
    marginVertical: verticalScale(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    width: horizontalScale(150),
    height: horizontalScale(150),
    marginBottom: verticalScale(20),
  },
  content: {
    width: horizontalScale(200),
  },
});

interface HeaderProps {
  isLogin: boolean;
  setIsLogin: (isLogin: boolean) => void;
}

function Header(props: HeaderProps): JSX.Element {
  const { isLogin, setIsLogin } = props;
  return (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Image style={styles.icon} source={require('../assets/zeebra-large.png')} />
      <View style={{ flexDirection: 'row', marginBottom: verticalScale(10) }}>
        <TouchableOpacity
          style={{ ...styles.contextSwitch, borderBottomColor: isLogin ? '#EC555E' : '#A9A9A9' }}
          onPress={() => setIsLogin(true)}
        >
          <Text
            style={{
              color: isLogin ? '#EC555E' : '#A9A9A9',
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              textAlign: 'center',
            }}
          >
            Login
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ ...styles.contextSwitch, borderBottomColor: !isLogin ? '#EC555E' : '#A9A9A9' }}
          onPress={() => setIsLogin(false)}
        >
          <Text
            style={{
              color: !isLogin ? '#EC555E' : '#A9A9A9',
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              textAlign: 'center',
            }}
          >
            Sign Up
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function Authentication(): JSX.Element {
  const [isLogin, setIsLogin] = React.useState(true);
  const [login, { error, isLoading }] = useLoginMutation({ fixedCacheKey: 'authorization-login' });

  if (isLoading) return <Loading />;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior="position">
          <Header isLogin={isLogin} setIsLogin={setIsLogin} />
          {error && (
            <View style={styles.error}>
              <Text style={styles.errorText}>{(error as FetchBaseQueryError).status}</Text>
            </View>
          )}
          {isLogin && <LoginForm />}
          {!isLogin && <SignupForm />}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
