import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

interface SettingsProps {}

function Settings(props: SettingsProps): JSX.Element {
  const auth = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity onPress={auth.signOut}>
        <View
          style={{
            backgroundColor: '#EC555E',
            padding: 2,
            borderRadius: 6,
            marginVertical: 10,
            height: 30,
            justifyContent: 'center',
            alignItems: 'center',
            width: 200,
          }}
        >
          <Text style={{ color: 'white', fontSize: 18 }}>Log Out</Text>
        </View>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

export default Settings;
