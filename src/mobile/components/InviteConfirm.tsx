import React from 'react';
import {
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  View,
  Alert,
  Image,
  Dimensions,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { TouchableWithoutFeedback } from 'react-native-gesture-handler';
import DatePicker from 'react-native-date-picker';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import { AddInverted, Back, Exit, Invite, Location } from './icons';
import Notification from './Notification';
import { useAppSelector } from '../redux/hooks';
import { useCreateEventMutation } from '../redux/features/apiSlice';
import Button from './Button';
import keyExtractor from '../util/keyExtractors';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  inviteButtonContainer: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'center',
    bottom: verticalScale(28),
    width: '100%',
    alignItems: 'center',
    zIndex: 1,
  },
  userContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: horizontalScale(16),
    marginVertical: verticalScale(8),
  },
  userItemTextContainer: {
    gap: horizontalScale(2),
  },
  userItemTextHeader: {
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Bold',
  },
  userItemTextSubHeader: {
    fontSize: scaleFont(11),
    fontFamily: 'SpaceGrotesk-Light',
  },
  userItemContent: {
    flexDirection: 'row',
    gap: horizontalScale(12),
    alignItems: 'center',
  },
  userAvatar: {
    width: horizontalScale(56),
    height: horizontalScale(56),
    borderRadius: horizontalScale(28),
  },
  header: {
    alignItems: 'center',
    gap: verticalScale(16),
    marginBottom: verticalScale(24),
  },
  headerText: {
    fontSize: scaleFont(13),
    color: '#FFFFFF',
    fontFamily: 'SpaceGrotesk-Bold',
  },
  headerContainer: {
    backgroundColor: '#2E2C2f',
    paddingTop: verticalScale(54),
    borderBottomRightRadius: width / 2,
    borderBottomLeftRadius: width / 2,
  },
  backButton: {
    marginLeft: horizontalScale(17),
  },
  locationName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(4),
  },
  locationNameInput: {
    fontSize: scaleFont(17),
    color: '#FFFFFF',
    fontFamily: 'SpaceGrotesk-Regular',
  },
  sectionContainer: {
    marginHorizontal: horizontalScale(16),
    marginTop: verticalScale(16),
  },
  selectorMenuSegment: {
    flex: 1,
    alignItems: 'center',
    margin: verticalScale(3),
    borderRadius: moderateScale(4),
    paddingVertical: verticalScale(8),
  },
  selectorMenuText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#000000',
  },
  dateContainer: {
    flexDirection: 'row',
    gap: moderateScale(8),
    alignItems: 'center',
  },
  sectionHeaderText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
  },
  emptyUserListText: {
    paddingTop: verticalScale(32),
    paddingHorizontal: horizontalScale(16),
    textAlign: 'center',
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
  },
});

function formatDate(date: Date): string {
  const isToday = date.toDateString() === new Date().toDateString();
  const [dateString, localeTime] = [
    date.toDateString().split(' ').slice(0, 3).join(' '),
    date.toLocaleTimeString(),
  ];

  return `${isToday ? 'Today' : dateString}, ${localeTime}`;
}

interface RenderUserProps {
  user: User;
  onRemove: () => void;
}

/**
 * Memoization equality function for the memeoized components
 * @param prevProps - previous props
 * @param nextProps - next props
 * @returns {boolean} - true if the props are equal, false otherwise
 */
function componentPropsIsEqual(prevProps: RenderUserProps, nextProps: RenderUserProps): boolean {
  return prevProps.user._id === nextProps.user._id;
}

/**
 * User component in list of users to invite
 */
const RenderUser = React.memo(({ user, onRemove }: RenderUserProps) => {
  return (
    <View style={styles.userContainer}>
      <View style={styles.userItemContent}>
        <Image
          source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
          style={styles.userAvatar}
        />
        <View style={styles.userItemTextContainer}>
          <Text style={styles.userItemTextHeader}>{user.firstName}</Text>
          <Text style={styles.userItemTextSubHeader}>@{user.username}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={onRemove}>
        <Exit size={scaleFont(20)} color="#AAAABB" />
      </TouchableOpacity>
    </View>
  );
}, componentPropsIsEqual);

type InviteConfirmProps = NativeStackScreenProps<
  NavigationTypes.InviteStackParamList,
  'InviteConfirm'
>;

export default function InviteConfirm(props: InviteConfirmProps): JSX.Element {
  const {
    route: {
      params: { inviteUsers, location, name, address },
    },
    navigation,
  } = props;
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const [createEvent, { isLoading }] = useCreateEventMutation();
  const [users, setUsers] = React.useState<User[]>();
  const [isPublic, setIsPublic] = React.useState<boolean>(true);
  const [description, setDescription] = React.useState<string>(name);
  const [dateOpen, setDateOpen] = React.useState<boolean>(false);
  const [date, setDate] = React.useState<Date | undefined>();
  const [confirmedUserIds, setConfirmedUserIds] = React.useState<string[]>(
    inviteUsers.map((user: User) => user._id),
  );

  // update list of confirmed user Ids to send in API call whenever user updates list on UI
  React.useEffect(() => {
    setUsers(inviteUsers.filter((user: User) => confirmedUserIds.includes(user._id)));
  }, [confirmedUserIds]);

  if (isLoading) {
    return <Loading />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Back size={scaleFont(24)} color="#AAAABB" />
        </TouchableOpacity>
        <View style={styles.header}>
          <Text style={styles.headerText}>Inviting Friends To:</Text>
          <KeyboardAvoidingView style={styles.locationName} behavior="height">
            <Location size={scaleFont(24)} color="#7A7A7A" />
            <TextInput
              style={styles.locationNameInput}
              onFocus={() => RNReactNativeHapticFeedback.trigger('impactHeavy', hapticOptions)}
              onChangeText={setDescription}
              value={description}
              returnKeyType="done"
            />
          </KeyboardAvoidingView>
        </View>
      </View>
      <View
        style={{
          ...styles.sectionContainer,
          backgroundColor: '#E1E1EB',
          flexDirection: 'row',
          borderRadius: moderateScale(6),
        }}
      >
        <TouchableOpacity
          style={{
            ...styles.selectorMenuSegment,
            backgroundColor: isPublic ? '#F8F8FF' : undefined,
          }}
          onPress={() => {
            RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
            setIsPublic(true);
          }}
        >
          <Text style={styles.selectorMenuText}>Public</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            ...styles.selectorMenuSegment,
            backgroundColor: !isPublic ? '#F8F8FF' : undefined,
          }}
          onPress={() => {
            RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
            setIsPublic(false);
          }}
        >
          <Text style={styles.selectorMenuText}>Anonymous</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.sectionContainer}>
        <View style={styles.dateContainer}>
          {!date && (
            <TouchableOpacity onPress={() => setDateOpen(true)}>
              <AddInverted size={scaleFont(17)} color="#AAAABB" />
            </TouchableOpacity>
          )}
          <Text style={styles.sectionHeaderText}>
            {date ? `Time: ${formatDate(date)}` : 'Add Time'}
          </Text>
          {date && (
            <TouchableOpacity
              onPress={() => {
                setDate(undefined);
              }}
            >
              <Exit size={scaleFont(17)} color="#AAAABB" />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={{ ...styles.sectionContainer, gap: verticalScale(8) }}>
          <Text style={styles.sectionHeaderText}>Preview:</Text>
          <Notification
            message={`${isPublic ? jwt.firstName : 'Someone'} invited you to ${
              description !== name ? `${description} at ${name}` : description
            }${date ? ` on ${formatDate(date)}` : ''}${isPublic ? '!' : ' \uD83D\uDC40'}`}
          />
        </View>
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionHeaderText}>You are inviting:</Text>
        </View>
      </TouchableWithoutFeedback>
      {users?.length ? (
        <FlatList
          data={users}
          keyExtractor={keyExtractor}
          renderItem={({ item }) => (
            <RenderUser
              user={item}
              onRemove={() =>
                setConfirmedUserIds(confirmedUserIds.filter((id: string) => id !== item._id))
              }
            />
          )}
        />
      ) : (
        <Text style={styles.emptyUserListText}>
          No one yet! After creating the event, you&apos;ll recieve an event invite link you can
          share
        </Text>
      )}
      <View style={styles.inviteButtonContainer}>
        <Button
          onPress={() => {
            createEvent({
              inviteUsers: confirmedUserIds,
              location,
              name,
              time: date,
              address,
              description,
              public: isPublic,
            })
              .unwrap()
              .then((event: EventDomain) => {
                Alert.alert('Invites Sent!', 'Your friends are coming soon.', [
                  { text: 'OK', onPress: () => navigation.navigate('Map', { eventId: event._id }) },
                ]);
              })
              .catch((err: unknown) => {
                Alert.alert('Oops, our bad!', JSON.stringify(err));
              });
          }}
          text="SEND 'EM"
        />
      </View>
      <DatePicker
        modal
        open={dateOpen}
        date={date || new Date()}
        onConfirm={(newDate) => {
          setDateOpen(false);
          setDate(newDate);
        }}
        onCancel={() => setDateOpen(false)}
      />
    </View>
  );
}
