import { BlurView } from '@react-native-community/blur';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import MapboxGL from '@rnmapbox/maps';
import { AxiosError } from 'axios';
import React from 'react';
import { Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { getEvent, getUser, searchPosts, updateEventResponse } from '../api/zeebra.api';
import { useAppSelector } from '../redux/hooks';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';
import { Exit } from './icons';
import Loading from './Loading';
import Modal from './Modal';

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

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: verticalScale(32),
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
  subTitle: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
  },
  listEmptyText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
    textAlign: 'center',
  },
  sectionContainer: {
    marginTop: verticalScale(4),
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
});

function formatDate(time: string): string {
  const date = new Date(time);
  const isToday = date.toDateString() === new Date().toDateString();
  const [dateString, localeTime] = [
    date.toDateString().split(' ').slice(0, 3).join(' '),
    date.toLocaleTimeString(),
  ];

  return `${isToday ? 'Today' : dateString}, ${localeTime}`;
}

function formatResponseText(response: 'yes' | 'no' | 'undecided' | 'none'): string {
  if (response === 'yes') return '\uD83D\uDC4D';
  if (response === 'no') return '\uD83D\uDC4E';
  return 'RSVP';
}

function ResponseButtons({
  response,
  setResponse,
}: {
  response: 'yes' | 'no' | 'undecided' | 'none';
  setResponse: (newResponse: 'yes' | 'no' | 'undecided') => void;
}): JSX.Element {
  const [choicesOpen, setChoicesOpen] = React.useState<boolean>(false);

  if (choicesOpen) {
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

function onUserClick(id: string, navigation: NavigationProp<ReactNavigation.RootParamList>) {
  // TODO: Add global loading component
  Promise.all([getUser(id), searchPosts(`user=${id}`)])
    .then((values) => {
      navigation.navigate('Map', {
        user: values[0].data,
        postsFromSearch: values[1].data,
      });
    })
    .catch((error: AxiosError) => {
      // TODO: handle error
      console.log(error);
    });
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

  // format guests into a list of JSX elements
  const YesGuests = React.useMemo((): JSX.Element => {
    return (
      <View>
        {yesGuests?.map((guest: GuestResponse) => (
          <TouchableOpacity
            key={guest.userId._id}
            onPress={() => onUserClick(guest.userId._id, navigation)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: horizontalScale(8),
              marginVertical: verticalScale(3),
              paddingHorizontal: horizontalScale(16),
            }}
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
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: horizontalScale(8),
              marginVertical: verticalScale(3),
              paddingHorizontal: horizontalScale(16),
            }}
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
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: horizontalScale(8),
              marginVertical: verticalScale(3),
              paddingHorizontal: horizontalScale(16),
            }}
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
      <View style={{ paddingVertical: verticalScale(8) }}>
        {yesGuests.length > 0 ? YesGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}
        <View
          style={{
            marginTop: verticalScale(16),
            marginBottom: verticalScale(8),
            marginHorizontal: horizontalScale(16),
          }}
        >
          <Text style={styles.subTitle}>Not Going:</Text>
        </View>
        {noGuests.length > 0 ? NoGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}
        <View
          style={{
            marginTop: verticalScale(16),
            marginBottom: verticalScale(8),
            marginHorizontal: horizontalScale(16),
          }}
        >
          {undecidedGuests.length > 0 && (
            <Text style={styles.subTitle}>
              +{undecidedGuests.length} others who haven&apos;t responded yet...
            </Text>
          )}
        </View>
        <BlurView
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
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
    <View style={{ paddingVertical: verticalScale(8) }}>
      {yesGuests.length > 0 ? YesGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}
      <View
        style={{
          marginTop: verticalScale(16),
          marginBottom: verticalScale(8),
          marginHorizontal: horizontalScale(16),
        }}
      >
        <Text style={styles.subTitle}>Not Going:</Text>
      </View>
      {noGuests.length > 0 ? NoGuests : <Text style={styles.listEmptyText}>No one yet!</Text>}

      {/* If the host of the event, show who is undecided */}
      {undecidedGuests.length > 0 && isHost && (
        <View>
          <View
            style={{
              marginTop: verticalScale(16),
              marginBottom: verticalScale(8),
              marginHorizontal: horizontalScale(16),
            }}
          >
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
        <View
          style={{
            marginTop: verticalScale(32),
            marginBottom: verticalScale(8),
            marginHorizontal: horizontalScale(16),
          }}
        >
          <Text style={styles.subTitle}>
            +{undecidedGuests.length} others who haven&apos;t responded yet...
          </Text>
        </View>
      )}
    </View>
  );
}

interface EventProps {
  eventType: string;
  eventId: string;
  setLocation?: (config: MapboxGL.CameraStop | MapboxGL.CameraStops) => void;
  onSwipeDown: () => void;
}

export default function Event(props: EventProps): JSX.Element {
  const [loading, setLoading] = React.useState<boolean>(true);
  const [event, setEvent] = React.useState<EventDomain>();
  const [refreshing, setRefreshing] = React.useState(false);
  const [response, setResponse] = React.useState<'yes' | 'no' | 'undecided' | 'none'>('undecided');
  const { eventType, eventId, onSwipeDown, setLocation } = props;
  const myId: string = (useAppSelector((state) => state.authentication.jwt) as Jwt).id;

  // pull to refresh
  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    getEvent(eventId)
      .then((eventResponse: ApiResponse) => {
        // assign types
        const eventData: EventDomain = eventResponse.data;

        // evaluate RSVP status
        if (eventData.hostId._id === myId) {
          // current user is event host
          setResponse('none');
        } else {
          // check RSVP status
          for (let i = 0; i < eventData.responses.length; i++) {
            if (eventData.responses[i].userId._id === myId) {
              setResponse(eventData.responses[i].response);
              break;
            }
          }
        }

        setEvent(eventData);
        // move map camera to event location
        if (event && setLocation) {
          setLocation({
            centerCoordinate: [event.location.coordinates[0], event.location.coordinates[1] - 0.02],
            zoomLevel: 12,
            animationMode: 'easeTo',
          });
        }
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => {
        setRefreshing(false);
        RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
      });
  }, []);

  // function to response to an event
  const updateResponse = React.useCallback((newResponse: 'yes' | 'no' | 'undecided') => {
    setLoading(true);
    updateEventResponse(eventId, newResponse)
      .then((updatedEvent: ApiResponse) => {
        // update the response and set the event to evaluate if anything has changed
        setResponse(newResponse);
        setEvent(updatedEvent.data);
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => {
        setLoading(false);
        RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
      });
  }, []);

  // get event from params
  React.useEffect(() => {
    setLoading(true);
    getEvent(eventId)
      .then((eventResponse: ApiResponse) => {
        // assign types
        const eventData: EventDomain = eventResponse.data;

        // evaluate RSVP status
        if (eventData.hostId._id === myId) {
          // current user is event host
          setResponse('none');
        } else {
          // check RSVP status
          for (let i = 0; i < eventData.responses.length; i++) {
            if (eventData.responses[i].userId._id === myId) {
              setResponse(eventData.responses[i].response);
              break;
            }
          }
        }

        setEvent(eventData);
        // move map camera to event location
        if (event && setLocation) {
          setLocation({
            centerCoordinate: [event.location.coordinates[0], event.location.coordinates[1] - 0.02],
            zoomLevel: 12,
            animationMode: 'easeTo',
          });
        }
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [eventId]);

  if (loading) {
    return <Loading />;
  }

  return (
    <Modal onClose={onSwipeDown}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        style={styles.container}
      >
        <View style={{ gap: verticalScale(8), marginHorizontal: horizontalScale(16) }}>
          {/* If hosting the event */}
          {response === 'none' && (
            <Text style={styles.titleTop}>
              {`You ${event?.public ? '' : 'anonymously'} invited people to ${
                event?.description !== event?.name ? `${event?.description} at` : ''
              }`}
            </Text>
          )}

          {/* If a guest at the event, either see host name or anonymous */}
          {response !== 'none' && (
            <Text style={styles.titleTop}>
              {`${event?.public ? event?.hostId.firstName : 'Someone'} ${
                event?.description !== event?.name
                  ? `invited you to ${event?.description} at`
                  : 'invited you to'
              }`}
            </Text>
          )}
          <Text style={styles.titleMiddle}>{event?.name}</Text>
          <Text style={styles.titleTop}>{event && formatDate(event.time)}</Text>
        </View>
        <View style={{ marginTop: verticalScale(32) }}>
          <View style={{ marginBottom: verticalScale(8), marginHorizontal: horizontalScale(16) }}>
            <Text style={styles.subTitle}>Going:</Text>
          </View>
          <GuestList
            yesGuests={
              event?.responses.filter(
                (guestResponse: GuestResponse) => guestResponse.response === 'yes',
              ) || []
            }
            noGuests={
              event?.responses.filter(
                (guestResponse: GuestResponse) => guestResponse.response === 'no',
              ) || []
            }
            undecidedGuests={
              event?.responses.filter(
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
