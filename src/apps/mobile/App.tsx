import React from 'react';
import {SafeAreaView, StyleSheet} from 'react-native';

function App(): JSX.Element {
  return <SafeAreaView style={styles.sectionContainer}></SafeAreaView>;
}

const styles = StyleSheet.create({
  sectionContainer: {
    backgroundColor: 'white',
  },
});

export default App;
