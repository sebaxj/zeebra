import React from 'react';
import { View } from 'react-native';
import Notification from './Notification';

function Activity(): JSX.Element {
  return (
    <View>
      <Notification message="You have a new message" />
    </View>
  );
}

export default Activity;
