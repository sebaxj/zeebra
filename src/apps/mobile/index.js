/**
 * @format
 */

import { NavigationContainer } from '@react-navigation/native';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

function AppContainer() {
  return (
    <NavigationContainer>
      <App />
    </NavigationContainer>
  );
}

AppRegistry.registerComponent(appName, () => AppContainer);
