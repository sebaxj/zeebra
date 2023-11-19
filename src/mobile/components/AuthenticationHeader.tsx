import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Image } from 'react-native';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    marginBottom: verticalScale(13),
  },
  icon: {
    width: horizontalScale(150),
    height: horizontalScale(150),
    marginBottom: verticalScale(20),
  },
  contextSwitch: {
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    marginHorizontal: horizontalScale(10),
    marginVertical: verticalScale(10),
    borderBottomWidth: horizontalScale(2),
    width: horizontalScale(80),
  },
  contextText: {
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Bold',
    textAlign: 'center',
  },
});

interface HeaderProps {
  isLogin: boolean;
  setIsLogin: (isLogin: boolean) => void;
}

/**
 * Header component for the login and signup screens which controls
 * the context switch between the two screens.
 */
export default function AuthenticationHeader(props: HeaderProps): JSX.Element {
  const { isLogin, setIsLogin } = props;
  return (
    <View style={styles.container}>
      <Image style={styles.icon} source={require('../assets/zeebra-large.png')} />
      <View style={styles.content}>
        <TouchableOpacity
          style={{ ...styles.contextSwitch, borderBottomColor: isLogin ? '#EC555E' : '#A9A9A9' }}
          onPress={() => setIsLogin(true)}
        >
          <Text
            style={{
              ...styles.contextText,
              color: isLogin ? '#EC555E' : '#A9A9A9',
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
              ...styles.contextText,
              color: !isLogin ? '#EC555E' : '#A9A9A9',
            }}
          >
            Sign Up
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
