import { BlurView } from '@react-native-community/blur';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    borderRadius: moderateScale(16),
    marginHorizontal: horizontalScale(16),
    marginVertical: verticalScale(8),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
    height: verticalScale(60),
    width: horizontalScale(358),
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
  },
  title: {
    fontSize: scaleFont(17),
    fontWeight: 'bold',
  },
  message: {
    fontSize: scaleFont(13),
  },
});

function Notification({ message }: { message: string }): JSX.Element {
  return (
    <View style={styles.container}>
      <View style={styles.background} />
      <BlurView style={{ flex: 1 }} blurType="light" blurAmount={2}>
        <View style={styles.content}>
          <Text style={styles.title}>Zeebra</Text>
          <Text style={styles.message}>{message}</Text>
        </View>
      </BlurView>
    </View>
  );
}

export default Notification;
