import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Text, SafeAreaView, StyleSheet, TouchableOpacity } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

type MyProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'MyProfile'>;

function MyProfile(props: MyProfileProps): JSX.Element {
  const { navigation } = props;
  return (
    <SafeAreaView style={styles.container}>
      <Text>Edit Profile</Text>
      <TouchableOpacity onPress={() => navigation.navigate('Settings', {})}>
        <Text>Settings</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

export default MyProfile;
