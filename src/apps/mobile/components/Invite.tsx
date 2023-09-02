import React from 'react';
import {
  FlatList,
  Text,
  SafeAreaView,
  TouchableOpacity,
  StyleSheet,
  Image,
  View,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import debounce from '../util/Debounce';
import CustomHeader from './CustomHeader';
import { Invite as InviteIcon } from './icons';
import SearchBar from './SearchBar';
import { useAppSelector } from '../redux/hooks';
import keyExtractor from '../util/keyExtractors';
import Button from './Button';
import {
  useGetFeaturesFromCoordsQuery,
  useLazyGetFeaturesFromAddressQuery,
} from '../redux/features/geocodingApiSlice';
import { LocationState } from '../redux/features/locationSlice';
import { useGetFollowingQuery } from '../redux/features/apiSlice';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  userAvatar: {
    width: horizontalScale(86),
    height: horizontalScale(86),
    borderRadius: horizontalScale(43),
    borderColor: '#EC555E',
  },
  userContainer: {
    alignItems: 'center',
    gap: verticalScale(8),
    marginVertical: horizontalScale(12),
    marginHorizontal: horizontalScale(15),
  },
  userContent: {
    width: '100%',
    gap: horizontalScale(2),
  },
  userHeader: {
    flexDirection: 'row',
  },
  userHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Bold',
  },
  userSubHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Light',
  },
  locationListItem: {
    paddingBottom: verticalScale(12),
    paddingHorizontal: horizontalScale(12),
  },
  locationText: {
    fontSize: scaleFont(16),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  locationListContainer: {
    zIndex: 1,
  },
  locationListContent: {
    position: 'absolute',
    width: '100%',
    paddingHorizontal: horizontalScale(17),
  },
  locationList: {
    backgroundColor: '#F8F8FF',
  },
  userListContainer: {
    marginTop: verticalScale(44),
  },
  userList: {
    marginHorizontal: horizontalScale(14),
  },
  userListHeader: {
    marginHorizontal: horizontalScale(16),
    marginTop: verticalScale(8),
    gap: verticalScale(2),
  },
  nextButtonContainer: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    right: horizontalScale(20),
    bottom: verticalScale(28),
    zIndex: 1,
  },
  userListHeaderText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
  },
  userListHeaderSubtext: {
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#909090',
  },
});

interface RenderLocationProps {
  item: Feature;
  setLocation: (location: GeoJSONPoint & { name: string; address: string }) => void;
  onSelect: (text: string) => void;
  setAutocomplete: (features: Feature[]) => void;
}

interface RenderUserProps {
  user: User;
  onClick: () => void;
  onRemove: () => void;
}

/**
 * Memoization equality function for the memeoized components
 * @param prevProps - previous props
 * @param nextProps - next props
 * @returns {boolean} - true if the props are equal, false otherwise
 */
function componentPropsIsEqual(
  prevProps: RenderLocationProps | RenderUserProps,
  nextProps: RenderLocationProps | RenderUserProps,
): boolean {
  if ('item' in prevProps && 'item' in nextProps) {
    // arguments are both RenderLocationProps
    return prevProps.item.properties.place_id === nextProps.item.properties.place_id;
  }
  if ('user' in prevProps && 'user' in nextProps) {
    // arguments are both RenderUserProps
    return prevProps.user._id === nextProps.user._id;
  }

  // default
  return false;
}

/**
 * Location component for flatlist rendering below search bar
 */
const RenderLocation = React.memo(
  ({ item, setLocation, onSelect, setAutocomplete }: RenderLocationProps): JSX.Element => {
    // return place item
    let displayName: string;
    if (item.properties.type === 'administrative') {
      // place is a city, state, or country
      const dataArr: string[] = [
        item.properties.namedetails.name,
        item.properties.address.state,
      ].filter((entry) => entry !== undefined);
      displayName = dataArr.join(', ');
    } else {
      // else, return data as the name, city, and state
      const dataArr: string[] = [
        item.properties.namedetails.name,
        item.properties.address.village || item.properties.address.county,
        item.properties.address.state,
      ].filter((entry) => entry !== undefined);
      displayName = dataArr.join(', ');
    }

    return (
      <TouchableOpacity
        onPress={() => {
          setLocation({
            type: 'Point',
            coordinates: item.geometry.coordinates as [number, number],
            name: item.properties.namedetails.name,
            address: item.properties.display_name,
          });
          onSelect(displayName);
          setAutocomplete([]);
        }}
        style={styles.locationListItem}
      >
        <Text style={styles.locationText}>{displayName}</Text>
      </TouchableOpacity>
    );
  },
  componentPropsIsEqual,
);

/**
 * User component for rendering 3-column flatlist of users possible to select
 */
const RenderUser = React.memo(({ user, onClick, onRemove }: RenderUserProps) => {
  const [selected, setSelected] = React.useState(false);

  return (
    <TouchableOpacity
      onPress={() => {
        if (selected) {
          onRemove();
        } else {
          onClick();
        }
        setSelected(!selected);
      }}
      style={styles.userContainer}
    >
      <View style={styles.userContent}>
        <View style={styles.userHeader}>
          <Text numberOfLines={1} style={styles.userHeaderText}>
            {user.firstName}
          </Text>
        </View>
        <View style={styles.userHeader}>
          <Text numberOfLines={1} style={styles.userSubHeaderText}>
            @{user.username}
          </Text>
        </View>
      </View>
      <Image
        source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
        style={{
          ...styles.userAvatar,
          borderWidth: selected ? moderateScale(4) : 0,
        }}
      />
    </TouchableOpacity>
  );
}, componentPropsIsEqual);

type InviteProps = NativeStackScreenProps<NavigationTypes.InviteStackParamList, 'Invite'>;

/**
 * Invite screen for inviting users to an event
 */
export default function Invite(props: InviteProps): JSX.Element {
  const [selectedUsers, setSelectedUsers] = React.useState<User[]>([]);
  const [users, setUsers] = React.useState<User[]>([]);
  const [location, setLocation] = React.useState<
    GeoJSONPoint & { name: string; address: string }
  >();
  const [search, setSearch] = React.useState('');
  const [autocomplete, setAutocomplete] = React.useState<Feature[]>([]);
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const [refreshing, setRefreshing] = React.useState<boolean>(false);

  // lazy query to translate an address into GeoJSON features
  const [getFeaturesFromAddress] = useLazyGetFeaturesFromAddressQuery();

  const userLocation: LocationState = useAppSelector((state) => state.location) as LocationState;

  // populate search field with address of current user location
  const getFeaturesFromCoordsQuery = useGetFeaturesFromCoordsQuery(userLocation);

  // get all users for the user to invite
  const {
    data: followingUsers,
    error: getFollowingUsersError,
    isLoading: getFollowingIsLoading,
    refetch: refetchFollowing,
  } = useGetFollowingQuery({ id: jwt.id, userIds: [] });

  const { navigation } = props;

  // debounce location autocomplete handler
  const handleAutocomplete = React.useCallback(
    debounce(async (searchString): Promise<void> => {
      try {
        // query features from address, or hit cache is searchString has already been queried
        const features: Feature[] = await getFeaturesFromAddress(searchString, true).unwrap();
        setAutocomplete(features);
      } catch (err: unknown) {
        Alert.alert('Oops, our bad...', JSON.stringify(err));
      }
    }, 600),
    [],
  );

  // manage result from initial get features from coords query
  React.useEffect(() => {
    if (getFeaturesFromCoordsQuery.isSuccess) {
      setLocation({
        type: 'Point',
        coordinates: getFeaturesFromCoordsQuery.data[0].geometry.coordinates as [number, number],
        name: getFeaturesFromCoordsQuery.data[0].properties.namedetails.name,
        address: getFeaturesFromCoordsQuery.data[0].properties.display_name,
      });
      setSearch(getFeaturesFromCoordsQuery.data[0].properties.namedetails.name);
    }
  }, [getFeaturesFromCoordsQuery.data, getFeaturesFromCoordsQuery.isSuccess]);

  // manage error from get following users query
  React.useEffect(() => {
    if (getFollowingUsersError) {
      Alert.alert('Oops, our bad...', JSON.stringify(getFollowingUsersError));
    } else if (followingUsers) {
      // filter out 'Zeebra' from users eligible to Invite
      // and transform PopulatedFollowingUserRelationship to User
      const transformedFollowingUsers: User[] = [];
      followingUsers.forEach((user: PopulatedFollowingUserRelationship) => {
        if (user.secondaryUserId.username !== 'zeebra')
          transformedFollowingUsers.push(user.secondaryUserId);
      });
      setUsers(transformedFollowingUsers);
    }
  }, [followingUsers, getFollowingUsersError]);

  if (getFollowingIsLoading || getFeaturesFromCoordsQuery.isLoading) {
    return <Loading />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader title="INVITE" marginTop={verticalScale(12)} />
      <View style={styles.locationListContainer}>
        <View style={styles.locationListContent}>
          <SearchBar
            placeholder="Search location to invite friends to"
            value={search}
            onValueChange={(text: string) => {
              handleAutocomplete(text);
              setSearch(text);
            }}
            onClear={() => {
              setSearch('');
              setAutocomplete([]);
            }}
            onCancel={() => {
              setSearch('');
              setAutocomplete([]);
            }}
          />
          {autocomplete.length ? (
            <FlatList
              style={styles.locationList}
              data={autocomplete}
              renderItem={({ item }) => (
                <RenderLocation
                  item={item}
                  setLocation={setLocation}
                  onSelect={setSearch}
                  setAutocomplete={setAutocomplete}
                />
              )}
              keyExtractor={keyExtractor}
            />
          ) : null}
        </View>
      </View>
      <View style={styles.userListContainer}>
        <View style={styles.userListHeader}>
          <Text style={styles.userListHeaderText}>Quick add users to invite:</Text>
          <Text style={styles.userListHeaderSubtext}>
            (don&apos;t worry, you&apos;ll get a sharable link after the event has been created)
          </Text>
        </View>

        <FlatList
          style={styles.userList}
          data={users}
          numColumns={3}
          refreshing={refreshing}
          keyExtractor={keyExtractor}
          renderItem={({ item }) => (
            <RenderUser
              user={item}
              onClick={() => setSelectedUsers([...selectedUsers, item])}
              onRemove={() =>
                setSelectedUsers(selectedUsers.filter((user: User) => user._id !== item._id))
              }
            />
          )}
          onRefresh={() => {
            setRefreshing(true);
            refetchFollowing();
            getFeaturesFromCoordsQuery.refetch();
            RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
            setRefreshing(false);
          }}
        />
      </View>
      <View style={styles.nextButtonContainer}>
        <Button
          text="NEXT"
          active={search.length > 0}
          onPress={() => {
            // confirm invites
            navigation.navigate('InviteConfirm', {
              inviteUsers: selectedUsers,
              location: {
                type: 'Point',
                coordinates: location?.coordinates as [number, number],
              },
              name: location?.name as string,
              address: location?.address as string,
            });
          }}
        >
          <InviteIcon size={scaleFont(16)} color="#FFFFFF" />
        </Button>
      </View>
    </SafeAreaView>
  );
}
