import { BlurView } from '@react-native-community/blur';
import { useNavigation } from '@react-navigation/native';
import MapboxGL from '@rnmapbox/maps';
import { AxiosError } from 'axios';
import React from 'react';
import { Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { getEvent, getUser, searchPosts } from '../api/zeebra.api';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';
import { Exit } from './icons';
import Loading from './Loading';
import Modal from './Modal';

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

function ResponseButtons({
  response,
  setResponse,
}: {
  response: string;
  setResponse: (newResponse: string) => void;
}): JSX.Element {
  const [choicesOpen, setChoicesOpen] = React.useState<boolean>(false);

  if (choicesOpen) {
    return (
      <View style={styles.rsvpButtonContainer}>
        <TouchableOpacity
          onPress={() => {
            setResponse('\uD83D\uDC4E');
            setChoicesOpen(false);
          }}
          style={styles.rsvpButton}
        >
          <Text style={styles.buttonText}>NO {'\uD83D\uDC4E'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setResponse('RSVP');
            setChoicesOpen(false);
          }}
        >
          <Exit size={scaleFont(32)} color="#AAAABB" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setResponse('\uD83D\uDC4D');
            setChoicesOpen(false);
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
          backgroundColor: response !== 'RSVP' ? '#B6465F' : '#AAAABB',
        }}
      >
        <Text
          style={{
            ...styles.buttonText,
            fontSize: response !== 'RSVP' ? scaleFont(34) : scaleFont(17),
          }}
        >
          {response}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function onUserClick(id: string, navigation) {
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
  guestList,
  hidden,
}: {
  guestList: {
    _id: string;
    firstName: string;
    lastName: string;
    username: string;
    private: boolean;
    profilePicture: string;
  }[];
  hidden: boolean;
}): JSX.Element {
  const navigation = useNavigation();

  // format guests
  const Guests = React.useMemo((): JSX.Element => {
    return (
      <View>
        {guestList?.map(
          (guest: {
            _id: string;
            firstName: string;
            lastName: string;
            username: string;
            private: boolean;
            profilePicture: string;
          }) => (
            <TouchableOpacity
              key={guest._id}
              onPress={() => onUserClick(guest._id, navigation)}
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
                  uri: `https://cdn.zeebra.app/profile-pictures/${guest.profilePicture}-250`,
                }}
                style={styles.userAvatar}
              />
              <Text style={styles.guestListText}>
                {guest.firstName} {guest.lastName}
              </Text>
            </TouchableOpacity>
          ),
        )}
      </View>
    );
  }, [guestList]);

  // blur component if user hasn't RSVP'd
  if (hidden) {
    return (
      <View style={{ paddingVertical: verticalScale(8) }}>
        {Guests}
        <View
          style={{
            marginTop: verticalScale(16),
            marginBottom: verticalScale(8),
            marginHorizontal: horizontalScale(16),
          }}
        >
          <Text style={styles.subTitle}>Not Going:</Text>
        </View>
        <View
          style={{
            marginTop: verticalScale(16),
            marginBottom: verticalScale(8),
            marginHorizontal: horizontalScale(16),
          }}
        >
          <Text style={styles.subTitle}>+3 others who haven&apos;t responded yet...</Text>
        </View>
        <BlurView
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          blurType="light"
          blurAmount={8}
          reducedTransparencyFallbackColor="#F8F8FF"
        >
          <View
            style={{
              marginVertical: verticalScale(16),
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
      {Guests}
      <View
        style={{
          marginTop: verticalScale(16),
          marginBottom: verticalScale(8),
          marginHorizontal: horizontalScale(16),
        }}
      >
        <Text style={styles.subTitle}>Not Going:</Text>
      </View>
      <View
        style={{
          marginTop: verticalScale(16),
          marginBottom: verticalScale(8),
          marginHorizontal: horizontalScale(16),
        }}
      >
        <Text style={styles.subTitle}>+3 others who haven&apos;t responded yet...</Text>
      </View>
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
  const [response, setResponse] = React.useState<string>('RSVP');
  const { eventType, eventId, onSwipeDown, setLocation } = props;

  // pull to refresh
  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // TODO: get responses
    getEvent(eventId)
      .then((response: ApiResponse) => {
        setEvent(response.data);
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

  // get event from params
  React.useEffect(() => {
    setLoading(true);
    getEvent(eventId)
      .then((response: ApiResponse) => {
        setEvent(response.data);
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
          <Text style={styles.titleTop}>
            {`${event?.public ? event?.hostId.firstName : 'Someone'} ${
              event?.description !== event?.name
                ? `invited you to ${event?.description} at`
                : 'invited you to'
            }`}
          </Text>
          <Text style={styles.titleMiddle}>{event?.name}</Text>
          <Text style={styles.titleTop}>{event ? formatDate(event.time) : ''}</Text>
        </View>
        <View style={{ marginTop: verticalScale(32) }}>
          <View style={{ marginBottom: verticalScale(8), marginHorizontal: horizontalScale(16) }}>
            <Text style={styles.subTitle}>Going:</Text>
          </View>
          <GuestList guestList={event?.inviteUsers || []} hidden={response === 'RSVP'} />
        </View>
      </ScrollView>
      <ResponseButtons response={response} setResponse={setResponse} />
    </Modal>
  );
}
