/**
 * @format
 */

import { AppRegistry, Text, TextInput } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import OneSignal from 'react-native-onesignal';
import Config from 'react-native-config';

// Text.defaultProps = Text.defaultProps || {};
// Text.defaultProps.maxFontSizeMultiplier = 1;
Text.allowFontScaling = false;
// TextInput.defaultProps = TextInput.defaultProps || {};
// TextInput.defaultProps.maxFontSizeMultiplier = 1;
TextInput.allowFontScaling = false;

/**
 * Configure OneSignal for Push Notifications
 */
// OneSignal Initialization
OneSignal.setAppId(Config.ONESIGNAL_APP_ID);

// promptForPushNotificationsWithUserResponse will show the native iOS or Android notification permission prompt.
OneSignal.promptForPushNotificationsWithUserResponse();

// Method for handling notifications opened
OneSignal.setNotificationOpenedHandler((notificationEvent) => {
  // TODO: Handle notification opened
  const { action, notification } = notificationEvent;
  // {type: 'Point', coordinates: [number, number], public: boolean, properties: {name: string}}
  console.log(notification.additionalData.location);
  if (action?.type) {
    console.log('Send RSVP then go to map');
  } else {
    console.log('Go to map');
  }
});

function AppWrapper() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <App />
    </GestureHandlerRootView>
  );
}

AppRegistry.registerComponent(appName, () => AppWrapper);
