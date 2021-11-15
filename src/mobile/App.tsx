import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
//import Hello from 'components/hello';

const App = () => {
  return (
    <View style={styles.centerContainer}>
      <Text style={styles.text}>Hello, World!</Text>
    </View>
  );
};

/*
 * Style Sheet
 */
const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  text: {
    fontSize: 18,
    fontFamily: 'Avenir Next',
  },
  centerText: {
    textAlign: 'center',
  },
});

export default App;
