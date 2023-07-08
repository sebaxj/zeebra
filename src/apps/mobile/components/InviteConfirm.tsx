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
import { AxiosError } from 'axios';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { TouchableWithoutFeedback } from 'react-native-gesture-handler';
import { createEvent } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import { AddInverted, Back, Exit, Invite, Location } from './icons';
import Notification from './Notification';
import DatePicker from 'react-native-date-picker';
import { useAppSelector } from '../redux/hooks';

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
  inviteButton: {
    backgroundColor: '#B6465F',
    shadowColor: '#000000',
    shadowOpacity: 0.8,
    shadowRadius: 2,
    shadowOffset: {
      height: 1,
      width: 1,
    },
    paddingVertical: verticalScale(12),
    paddingHorizontal: horizontalScale(32),
    flexDirection: 'row',
    gap: horizontalScale(10),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: moderateScale(8),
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
  userItemText: {
    gap: horizontalScale(2),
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
  locationName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(4),
  },
  header: {
    alignItems: 'center',
    gap: verticalScale(16),
    marginBottom: verticalScale(24),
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
  sectionContainer: {
    marginHorizontal: horizontalScale(16),
    marginTop: verticalScale(16),
  },
  menuSegment: {
    flex: 1,
    alignItems: 'center',
    margin: verticalScale(3),
    borderRadius: moderateScale(4),
    paddingVertical: verticalScale(8),
  },
  menuText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#000000',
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

function keyExtractor(user: User): string {
  return `${user._id}`;
}

const RenderUser = React.memo(({ user, onRemove }: { user: User; onRemove: () => void }) => {
  return (
    <View style={styles.userContainer}>
      <View style={styles.userItemContent}>
        <Image
          source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
          style={styles.userAvatar}
        />
        <View style={styles.userItemText}>
          <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}>
            {user.firstName}
          </Text>
          <Text style={{ fontSize: scaleFont(11), fontFamily: 'SpaceGrotesk-Light' }}>
            @{user.username}
          </Text>
        </View>
      </View>
      <TouchableOpacity onPress={onRemove}>
        <Exit size={scaleFont(20)} color="#AAAABB" />
      </TouchableOpacity>
    </View>
  );
});

type InviteConfirmProps = NativeStackScreenProps<
  NavigationTypes.InviteStackParamList,
  'InviteConfirm'
>;

function InviteConfirm(props: InviteConfirmProps): JSX.Element {
  const {
    route: {
      params: { inviteUsers, location, time, name, address },
    },
    navigation,
  } = props;
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const { firstName } = jwt;
  const [users, setUsers] = React.useState<User[]>();
  const [isPublic, setIsPublic] = React.useState<boolean>(true);
  const [description, setDescription] = React.useState<string>(name);
  const [dateOpen, setDateOpen] = React.useState<boolean>(false);
  const [date, setDate] = React.useState<Date>(new Date());
  const [customDate, setCustomDate] = React.useState<boolean>(false);
  const [confirmedUserIds, setConfirmedUserIds] = React.useState<string[]>(
    inviteUsers.map((user: User) => user._id),
  );
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!confirmedUserIds.length) {
      // if no users are selected, go back to the previous screen
      navigation.goBack();
    }

    setUsers(inviteUsers.filter((user: User) => confirmedUserIds.includes(user._id)));
  }, [confirmedUserIds]);

  if (loading) {
    return <Loading />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Back size={scaleFont(24)} color="#AAAABB" />
        </TouchableOpacity>
        <View style={styles.header}>
          <Text
            style={{ fontSize: scaleFont(13), color: '#FFFFFF', fontFamily: 'SpaceGrotesk-Bold' }}
          >
            Inviting Friends To:
          </Text>
          <KeyboardAvoidingView style={styles.locationName} behavior="height">
            <Location size={scaleFont(24)} color="#7A7A7A" />
            <TextInput
              style={{
                fontSize: scaleFont(17),
                color: '#FFFFFF',
                fontFamily: 'SpaceGrotesk-Regular',
              }}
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
            ...styles.menuSegment,
            backgroundColor: isPublic ? '#F8F8FF' : undefined,
          }}
          onPress={() => {
            RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
            setIsPublic(true);
          }}
        >
          <Text style={styles.menuText}>Public</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            ...styles.menuSegment,
            backgroundColor: !isPublic ? '#F8F8FF' : undefined,
          }}
          onPress={() => {
            RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
            setIsPublic(false);
          }}
        >
          <Text style={styles.menuText}>Anonymous</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.sectionContainer}>
        <View style={{ flexDirection: 'row', gap: moderateScale(8), alignItems: 'center' }}>
          {!customDate && (
            <TouchableOpacity onPress={() => setDateOpen(true)}>
              <AddInverted size={scaleFont(17)} color="#AAAABB" />
            </TouchableOpacity>
          )}
          <Text
            style={{
              fontSize: scaleFont(15),
              fontFamily: 'SpaceGrotesk-Medium',
              color: '#909090',
            }}
          >
            {customDate ? `Time: ${formatDate(date)}` : 'Add Time'}
          </Text>
          {customDate && (
            <TouchableOpacity
              onPress={() => {
                setCustomDate(false);
              }}
            >
              <Exit size={scaleFont(17)} color="#AAAABB" />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.sectionContainer}>
          <Text
            style={{
              fontSize: scaleFont(15),
              fontFamily: 'SpaceGrotesk-Medium',
              color: '#909090',
            }}
          >
            Preview:
          </Text>
          <View style={{ marginTop: verticalScale(8) }}>
            <Notification
              message={`${isPublic ? firstName : 'Someone'} invited you to ${
                description !== name ? `${description} at ${name}` : description
              }${customDate ? ` on ${formatDate(date)}` : ''}${isPublic ? '!' : ' \uD83D\uDC40'}`}
            />
          </View>
        </View>
        <View style={styles.sectionContainer}>
          <Text
            style={{
              fontSize: scaleFont(15),
              fontFamily: 'SpaceGrotesk-Medium',
              color: '#909090',
            }}
          >
            You are inviting:
          </Text>
        </View>
      </TouchableWithoutFeedback>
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
      <View style={styles.inviteButtonContainer}>
        <TouchableOpacity
          style={styles.inviteButton}
          onPress={() => {
            if (!confirmedUserIds.length) {
              Alert.alert(
                'Oops!',
                'It looks like you forgot to select friends to invite. Select friends by clicking on their avatar, or go to the main search page on the Explore page to add friends.',
                [{ text: 'OK', onPress: () => navigation.goBack() }],
              );
              return;
            }

            setLoading(true);
            createEvent({
              type: 'invite',
              inviteUsers: confirmedUserIds,
              location,
              name,
              time: customDate ? date : undefined,
              address,
              description,
              public: isPublic,
            })
              .then(() => {
                Alert.alert('Invites Sent!', 'Your friends are coming soon.', [
                  { text: 'OK', onPress: () => navigation.navigate('Map') },
                ]);
              })
              .catch((err: AxiosError) => {
                Alert.alert('Oops, our bad!', err.message, [{ text: 'OK' }]);
              })
              .finally(() => {
                setLoading(false);
              });
          }}
        >
          <Text
            style={{
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              letterSpacing: 1.5,
              color: '#FFFFFF',
            }}
          >
            SEND EM
          </Text>

          <Invite size={scaleFont(16)} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      <DatePicker
        modal
        open={dateOpen}
        date={date}
        onConfirm={(newDate) => {
          setDateOpen(false);
          setDate(newDate);
          setCustomDate(true);
        }}
        onCancel={() => setDateOpen(false)}
      />
    </View>
  );
}

export default InviteConfirm;
