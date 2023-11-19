/**
 * @format
 */

import { AppRegistry, Linking, Text, TextInput } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import OneSignal from 'react-native-onesignal';
import Config from 'react-native-config';
import store from './redux/store';
import { Provider } from 'react-redux';
import { zeebraApi } from './redux/features/apiSlice';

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
  const { action, notification } = notificationEvent;
  // notification.additionalData.event = { eventId: string }
  const { eventId } = notification.additionalData?.event || {};

  if (action?.type) {
    // send RSVP
    if (
      action.actionID === 'decline' ||
      notification.additionalData?.actionSelected === 'decline'
    ) {
      // dispatch updateEventRepsonse query
      store.dispatch(
        zeebraApi.endpoints.updateEventResponse.initiate({ id: eventId, response: 'declined' }),
      );
    } else if (
      action.actionID === 'accept' ||
      notification.additionalData?.actionSelected === 'accept'
    ) {
      // dispatch updateEventRepsonse query
      store.dispatch(
        zeebraApi.endpoints.updateEventResponse.initiate({ id: eventId, response: 'accept' }),
      );
    }

    // go to map
    Linking.openURL(`zeebra://event/${eventId}`);
  } else {
    // go to map
    Linking.openURL(`zeebra://event/${eventId}`);
  }
});

function AppWrapper() {
  return (
    <Provider store={store}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <App />
      </GestureHandlerRootView>
    </Provider>
  );
}

AppRegistry.registerComponent(appName, () => AppWrapper);
