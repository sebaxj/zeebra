import { BlurView } from '@react-native-community/blur';
import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    borderRadius: moderateScale(16),
    marginHorizontal: horizontalScale(16),
    marginVertical: verticalScale(8),
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
    height: verticalScale(60),
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(37, 37, 37, 0.5)',
  },
  content: {
    paddingHorizontal: horizontalScale(10),
    paddingVertical: verticalScale(10),
    flexDirection: 'row',
    gap: horizontalScale(10),
  },
  title: {
    fontSize: scaleFont(15),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  message: {
    fontSize: scaleFont(13),
    color: '#FFFFFF',
  },
  icon: {
    width: horizontalScale(40),
    height: horizontalScale(40),
  },
  textContainer: {
    justifyContent: 'center',
    flex: 1,
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  time: {
    fontSize: scaleFont(13),
    color: '#EBEBF5',
  },
});

function Notification({ message }: { message: string }): JSX.Element {
  return (
    <View style={styles.container}>
      <View style={styles.background} />
      <BlurView style={{ flex: 1 }} blurType="regular" blurAmount={2}>
        <View style={styles.content}>
          <Image style={styles.icon} source={require('../assets/zeebra.png')} />
          <View style={styles.textContainer}>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Zeebra</Text>
              <Text style={styles.time}>30s ago</Text>
            </View>
            <Text style={styles.message}>{message}</Text>
          </View>
        </View>
      </BlurView>
    </View>
  );
}

export default Notification;
