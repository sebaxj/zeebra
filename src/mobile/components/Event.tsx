import Clipboard from '@react-native-clipboard/clipboard';
import { BlurView } from '@react-native-community/blur';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import MapboxGL from '@rnmapbox/maps';
import { AxiosError } from 'axios';
import React from 'react';
import {
  Alert,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {
  useGetEventQuery,
  useLazyGetUserQuery,
  useLazySearchPostsQuery,
  useUpdateEventResponseMutation,
} from '../redux/features/apiSlice';
import { useAppSelector } from '../redux/hooks';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';
import { Exit } from './icons';
import Loading from './Loading';
import Modal from './Modal';

/**
 * React Native haptic feedback options.
 */
const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: verticalScale(32),
  },
  headerContainer: {
    gap: verticalScale(8),
    marginHorizontal: horizontalScale(16),
  },
  guestListContainer: {
    marginTop: verticalScale(8),
  },
  titleTop: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Regular',
    textAlign: 'center',
    color: '#000000',
  },
  titleMiddle: {
    fontSize: scaleFont(22),
    fontFamily: 'SpaceGrotesk-Bold',
    textAlign: 'center',
    color: '#000000',
  },
  rsvpButtonContainer: {
    position: 'absolute',
    bottom: verticalScale(24),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(24),
  },
  rsvpButton: {
    width: horizontalScale(80),
    height: horizontalScale(80),
    borderRadius: horizontalScale(40),
    backgroundColor: '#AAAABB',
    shadowColor: '#7A7A7A',
    shadowOpacity: 0.4,
    shadowRadius: 2,
    shadowOffset: {
      height: 2,
      width: 2,
    },
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#F8F8FF',
  },
  guestListText: {
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#000000',
    textAlign: 'center',
  },
  userAvatar: {
    width: horizontalScale(56),
    height: horizontalScale(56),
    borderRadius: horizontalScale(28),
  },
  userContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(8),
    marginVertical: verticalScale(3),
    paddingHorizontal: horizontalScale(16),
  },
  guestListContent: {
    paddingVertical: verticalScale(8),
  },
  listEmptyText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
    textAlign: 'center',
  },
  subTitle: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
  },
  blurredView: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  guestListHeadersContainer: {
    marginTop: verticalScale(16),
    marginBottom: verticalScale(8),
    marginHorizontal: horizontalScale(16),
  },
  inviteLinkButton: {
    alignSelf: 'center',
    marginTop: verticalScale(16),
  },
  copiedInviteLinkText: {
    color: '#5FC999',
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
  },
});

/**
 * Helper function to format the date and time of the event.
 * @param {string} time - The time of the event in ISO 8601 format.
 * @returns {string} The formatted date and time.
 */
function formatDate(time: string): string {
  const date = new Date(time);
  const isToday = date.toDateString() === new Date().toDateString();
  const [dateString, localeTime] = [
    date.toDateString().split(' ').slice(0, 3).join(' '),
    date.toLocaleTimeString(),
  ];

  return `${isToday ? 'Today' : dateString}, ${localeTime}`;
}

/**
 * Helper function to format the response text for the RSVP button depending on the user's response.
 * @param {string} response - The user's response to the event.
 * @returns {string} The formatted response text.
 */
function formatResponseText(response: 'yes' | 'no' | 'undecided' | 'none'): string {
  if (response === 'yes') return '\uD83D\uDC4D';
  if (response === 'no') return '\uD83D\uDC4E';
  return 'RSVP';
}

/**
 * Response Button component for the event page.
 */
function ResponseButtons({
  response,
  setResponse,
}: {
  response: 'yes' | 'no' | 'undecided' | 'none';
  setResponse: (newResponse: 'yes' | 'no' | 'undecided') => void;
}): JSX.Element {
  const [choicesOpen, setChoicesOpen] = React.useState<boolean>(false);

  if (choicesOpen) {
    // display the yes and no options
    return (
      <View style={styles.rsvpButtonContainer}>
        <TouchableOpacity
          onPress={() => {
            if (response !== 'no') {
              setResponse('no');
              setChoicesOpen(false);
            } else {
              setChoicesOpen(false);
            }
          }}
          style={styles.rsvpButton}
        >
          <Text style={styles.buttonText}>NO {'\uD83D\uDC4E'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            if (response !== 'undecided') {
              setResponse('undecided');
              setChoicesOpen(false);
            } else {
              setChoicesOpen(false);
            }
          }}
        >
          <Exit size={scaleFont(32)} color="#AAAABB" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            if (response !== 'yes') {
              setResponse('yes');
              setChoicesOpen(false);
            } else {
              setChoicesOpen(false);
            }
          }}
          style={styles.rsvpButton}
        >
          <Text style={styles.buttonText}>YES {'\uD83D\uDC4D'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // show single RSVP button
  return (
    <View style={styles.rsvpButtonContainer}>
      <TouchableOpacity
        onPress={() => setChoicesOpen(true)}
        style={{
          ...styles.rsvpButton,
          backgroundColor: response !== 'undecided' ? '#B6465F' : '#AAAABB',
        }}
      >
        <Text
          style={{
            ...styles.buttonText,
            fontSize: response !== 'undecided' ? scaleFont(34) : scaleFont(17),
          }}
        >
          {formatResponseText(response)}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

interface GuestResponse {
  _id: string;
  eventId: string;
  userId: {
    _id: string;
    firstName: string;
    lastName: string;
    username: string;
    private: boolean;
    profilePicture: string;
  };
  userPhoneNumber: string;
  response: 'yes' | 'no' | 'undecided';
}

function GuestList({
  yesGuests,
  noGuests,
  undecidedGuests,
  hidden,
  isHost,
}: {
  yesGuests: GuestResponse[];
  noGuests: GuestResponse[];
  undecidedGuests: GuestResponse[];
  hidden: boolean;
  isHost: boolean;
}): JSX.Element {
  const navigation = useNavigation();
  const [getUser] = useLazyGetUserQuery();
  const [getPosts] = useLazySearchPostsQuery();

  /**
   * Memoized function to navigate to user profile when a user is clicked
   */
  const onUserClick = React.useCallback((id: string) => {
    Promise.allSettled([getUser(id).unwrap(), getPosts(`user=${id}`).unwrap()]).then(
      (responses: [PromiseSettledResult<User>, PromiseSettledResult<PopulatedPost[]>]) => {
        if (responses[0].status === 'rejected' || responses[1].status === 'rejected') {
          Alert.alert(
            'Oops, our bad...',
            "There was an error loading this user's profile. Please try again later.",
          );
          return;
        }
        navigation.navigate('Map', {
          user: responses[0].value,
          posts: responses[1].value,
        });
      },
    );
  }, []);

  // format guests into a list of JSX elements
  const YesGuests = React.useMemo((): JSX.Element => {
    return (
      <View>
        {yesGuests?.map((guest: GuestResponse) => (
          <TouchableOpacity
            key={guest.userId._id}
            onPress={() => onUserClick(guest.userId._id, navigation)}
            style={styles.userContainer}
          >
            <Image
              source={{
                uri: `https://cdn.zeebra.app/profile-pictures/${guest.userId.profilePicture}-250`,
              }}
              style={styles.userAvatar}
            />
            <Text style={styles.guestListText}>
              {guest.userId.firstName} {guest.userId.lastName}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }, [yesGuests]);
  const NoGuests = React.useMemo((): JSX.Element => {
    return (
      <View>
        {noGuests?.map((guest: GuestResponse) => (
          <TouchableOpacity
            key={guest.userId._id}
            onPress={() => onUserClick(guest.userId._id, navigation)}
            style={styles.userContainer}
          >
            <Image
              source={{
                uri: `https://cdn.zeebra.app/profile-pictures/${guest.userId.profilePicture}-250`,
              }}
              style={styles.userAvatar}
            />
            <Text style={styles.guestListText}>
              {guest.userId.firstName} {guest.userId.lastName}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }, [noGuests]);
  const UndecidedGuests = React.useMemo((): JSX.Element => {
    if (!isHost) return <View />;
    return (
      <View>
        {undecidedGuests?.map((guest: GuestResponse) => (
          <TouchableOpacity
            key={guest.userId._id}
            onPress={() => onUserClick(guest.userId._id, navigation)}
            style={styles.userContainer}
          >
            <Image
              source={{
                uri: `https://cdn.zeebra.app/profile-pictures/${guest.userId.profilePicture}-250`,
              }}
              style={styles.userAvatar}
            />
            <Text style={styles.guestListText}>
              {guest.userId.firstName} {guest.userId.lastName}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }, [noGuests]);

  // blur component if user hasn't RSVP'd
  if (hidden) {
    return (
      <View style={styles.guestListContent}>
        {yesGuests.length > 0 ? YesGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}
        <View style={styles.guestListHeadersContainer}>
          <Text style={styles.subTitle}>Not Going:</Text>
        </View>
        {noGuests.length > 0 ? NoGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}
        <View style={styles.guestListHeadersContainer}>
          {undecidedGuests.length > 0 && (
            <Text style={styles.subTitle}>
              +{undecidedGuests.length} others who haven&apos;t responded yet...
            </Text>
          )}
        </View>
        <BlurView
          style={styles.blurredView}
          blurType="light"
          blurAmount={8}
          reducedTransparencyFallbackColor="#F8F8FF"
        >
          <View
            style={{
              marginVertical: verticalScale(32),
              justifyContent: 'center',
            }}
          >
            <Text style={styles.guestListText}>RSVP to see who else is going</Text>
          </View>
        </BlurView>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.guestListHeadersContainer}>
        <Text style={styles.subTitle}>Going:</Text>
      </View>
      {yesGuests.length > 0 ? YesGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}
      <View style={styles.guestListHeadersContainer}>
        <Text style={styles.subTitle}>Not Going:</Text>
      </View>
      {noGuests.length > 0 ? NoGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}

      {/* If the host of the event, show who is undecided */}
      {undecidedGuests.length > 0 && isHost && (
        <View>
          <View style={styles.guestListHeadersContainer}>
            <Text style={styles.subTitle}>Maybe:</Text>
          </View>
          {undecidedGuests.length > 0 ? (
            UndecidedGuests
          ) : (
            <Text style={styles.listEmptyText}>No one!</Text>
          )}
        </View>
      )}

      {/* If not the host of the event, show number of undecideds */}
      {undecidedGuests.length > 0 && !isHost && (
        <View style={styles.guestListHeadersContainer}>
          <Text style={styles.subTitle}>
            +{undecidedGuests.length} others who haven&apos;t responded yet...
          </Text>
        </View>
      )}
    </View>
  );
}

interface EventProps {
  eventId: string;
  setLocation?: (config: MapboxGL.CameraStop | MapboxGL.CameraStops) => void;
  onSwipeDown: () => void;
}

/**
 * Event modal component
 */
export default function Event(props: EventProps): JSX.Element {
  const { eventId, setLocation, onSwipeDown } = props;
  const [refreshing, setRefreshing] = React.useState(false);
  const navigation = useNavigation();
  const [response, setResponse] = React.useState<'yes' | 'no' | 'undecided' | 'none'>('undecided');
  const {
    data,
    isLoading: getEventIsLoading,
    isError: getEventIsError,
    error: getEventError,
    refetch: getEventRefetch,
  } = useGetEventQuery(eventId);
  const [
    updateEventResponse,
    {
      isLoading: updateEventResponseIsLoading,
      isError: updateEventResponseIsError,
      error: updateEventResponseError,
    },
  ] = useUpdateEventResponseMutation();
  const myId: string = (useAppSelector((state) => state.authentication.jwt) as Jwt).id;

  // boolean to track whether invite link has been clicked in the last 10 seconds or not
  const [inviteLinkClicked, setInviteLinkClicked] = React.useState<boolean>(false);

  /**
   * Memoized function to refresh the event modal
   */
  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    getEventRefetch()
      .unwrap()
      .then((event: EventDomain) => {
        // evaluate RSVP status
        if (event.hostId._id === myId) {
          // current user is event host
          setResponse('none');
        } else {
          // check RSVP status
          for (let i = 0; i < event.responses.length; i++) {
            if (event.responses[i].userId._id === myId) {
              setResponse(event.responses[i].response);
              break;
            }
          }
        }

        // move map camera to event location
        if (setLocation) {
          setLocation({
            centerCoordinate: [event.location.coordinates[0], event.location.coordinates[1] - 0.02],
            zoomLevel: 12,
            animationMode: 'easeTo',
          });
        }
      })
      .finally(() => {
        setRefreshing(false);
        RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
      });
  }, []);

  /**
   * Memoized function to update a user's response to an event
   */
  const updateResponse = React.useCallback((newResponse: 'yes' | 'no' | 'undecided') => {
    updateEventResponse({ id: eventId, response: newResponse });
    setResponse(newResponse);
  }, []);

  // effect hook to manage get event query
  React.useEffect(() => {
    // check for errors first
    if (getEventIsError && getEventError) {
      Alert.alert('Oops, our bad...', JSON.stringify(getEventError), [
        { text: 'OK', onPress: () => navigation.navigate('Map', {}) },
      ]);
    } else if (data) {
      // evaluate RSVP status
      if (data.hostId._id === myId) {
        // current user is event host
        setResponse('none');
      } else {
        // check RSVP status
        for (let i = 0; i < data.responses.length; i++) {
          if (data.responses[i].userId._id === myId) {
            setResponse(data.responses[i].response);
            break;
          }
        }
      }

      // move map camera to event location
      if (setLocation) {
        setLocation({
          centerCoordinate: [data.location.coordinates[0], data.location.coordinates[1] - 0.02],
          zoomLevel: 12,
          animationMode: 'easeTo',
        });
      }
      RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
    }
  }, [data, getEventIsError, getEventError]);

  // effect hook to manage update event response mutation
  React.useEffect(() => {
    if (updateEventResponseIsError && updateEventResponseError) {
      Alert.alert('Oops, our bad...', JSON.stringify(updateEventResponseError));
    }
  }, [updateEventResponseIsError, updateEventResponseError]);

  if (getEventIsLoading || updateEventResponseIsLoading) {
    return <Loading />;
  }

  return (
    <Modal onClose={onSwipeDown}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        style={styles.container}
      >
        <View style={styles.headerContainer}>
          {/* If hosting the event */}
          {response === 'none' && (
            <Text style={styles.titleTop}>
              {`You ${data?.public ? '' : 'anonymously'} invited people to ${
                data?.description !== data?.name ? `${data?.description} at` : ''
              }`}
            </Text>
          )}

          {/* If a guest at the event, either see host name or anonymous */}
          {response !== 'none' && (
            <Text style={styles.titleTop}>
              {`${data?.public ? data?.hostId.firstName : 'Someone'} ${
                data?.description !== data?.name
                  ? `invited you to ${data?.description} at`
                  : 'invited you to'
              }`}
            </Text>
          )}
          <Text style={styles.titleMiddle}>{data?.name}</Text>
          <Text style={styles.titleTop}>{data && formatDate(data.time)}</Text>
        </View>
        {response === 'none' && inviteLinkClicked && (
          <View style={styles.inviteLinkButton}>
            <Text style={styles.copiedInviteLinkText}>Copied!</Text>
          </View>
        )}
        {response === 'none' && !inviteLinkClicked && (
          <TouchableOpacity
            style={styles.inviteLinkButton}
            onPress={() => {
              if (data) {
                Clipboard.setString(`https://zeebra.app/event/${data._id}`);
                setInviteLinkClicked(true);
                setTimeout(() => setInviteLinkClicked(false), 10000);
              }
            }}
          >
            <Text style={styles.subTitle}>Click to Copy the Invite Link</Text>
          </TouchableOpacity>
        )}
        <View style={styles.guestListContainer}>
          <GuestList
            yesGuests={
              data?.responses.filter(
                (guestResponse: GuestResponse) => guestResponse.response === 'yes',
              ) || []
            }
            noGuests={
              data?.responses.filter(
                (guestResponse: GuestResponse) => guestResponse.response === 'no',
              ) || []
            }
            undecidedGuests={
              data?.responses.filter(
                (guestResponse: GuestResponse) => guestResponse.response === 'undecided',
              ) || []
            }
            hidden={response === 'undecided'}
            isHost={response === 'none'}
          />
        </View>
      </ScrollView>
      {response !== 'none' && <ResponseButtons response={response} setResponse={updateResponse} />}
    </Modal>
  );
}

Event.defaultProps = {
  setLocation: undefined,
};
