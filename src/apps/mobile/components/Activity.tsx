import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { verticalScale } from '../util/Metrics';
import CustomHeader from './CustomHeader';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
});

type ActivityProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Notifications'>;

function Activity(props: ActivityProps): JSX.Element {
  const { navigation } = props;

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader
        onBack={navigation.goBack}
        title="NOTIFICATIONS"
        marginTop={verticalScale(24)}
      />
    </SafeAreaView>
  );
}

export default Activity;
