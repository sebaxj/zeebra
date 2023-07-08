import axios, { AxiosError, AxiosResponse } from 'axios';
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
import { getFollowing } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import debounce from '../util/Debounce';
import { useLocation } from './LocationProvider';
import CustomHeader from './CustomHeader';
import { Invite as InviteIcon } from './icons';
import SearchBar from './SearchBar';
import { useAppSelector } from '../redux/hooks';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  userContainer: {
    alignItems: 'center',
    gap: verticalScale(8),
    marginVertical: horizontalScale(12),
    marginHorizontal: horizontalScale(15),
  },
  listContainer: {
    marginHorizontal: horizontalScale(14),
    marginTop: verticalScale(44),
  },
  userAvatar: {
    width: horizontalScale(86),
    height: horizontalScale(86),
    borderRadius: horizontalScale(43),
  },
  inviteButton: {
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
    justifyContent: 'flex-end',
    right: horizontalScale(20),
    bottom: verticalScale(28),
    zIndex: 1,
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
  locationListItem: {
    paddingBottom: verticalScale(12),
    paddingHorizontal: horizontalScale(12),
  },
});

function keyExtractor(item: Feature): string {
  return `${item.properties.place_id}`;
}

const RenderLocation = React.memo(
  ({
    item,
    setLocation,
    onSelect,
    setAutocomplete,
  }: {
    item: Feature;
    setLocation: (location: GeoJSONPoint & { name: string; address: string }) => void;
    onSelect: (text: string) => void;
    setAutocomplete: (features: Feature[]) => void;
  }): JSX.Element => {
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
        <Text style={{ fontSize: scaleFont(16), fontFamily: 'SpaceGrotesk-Regular' }}>
          {displayName}
        </Text>
      </TouchableOpacity>
    );
  },
);

const RenderUser = React.memo(
  ({ user, onClick, onRemove }: { user: User; onClick: () => void; onRemove: () => void }) => {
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
        <View style={{ width: '100%', gap: horizontalScale(2) }}>
          <View style={{ flexDirection: 'row' }}>
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: scaleFont(17),
                fontFamily: 'SpaceGrotesk-Bold',
              }}
            >
              {user.firstName}
            </Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: scaleFont(13),
                fontFamily: 'SpaceGrotesk-Light',
              }}
            >
              @{user.username}
            </Text>
          </View>
        </View>
        <Image
          source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
          style={{
            ...styles.userAvatar,
            borderWidth: selected ? moderateScale(4) : 0,
            borderColor: '#EC555E',
          }}
        />
      </TouchableOpacity>
    );
  },
);

type InviteProps = NativeStackScreenProps<NavigationTypes.InviteStackParamList, 'Invite'>;

function Invite(props: InviteProps): JSX.Element {
  const [following, setFollowing] = React.useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = React.useState<User[]>([]);
  const [location, setLocation] = React.useState<
    GeoJSONPoint & { name: string; address: string }
  >();
  const [search, setSearch] = React.useState('');
  const [autocomplete, setAutocomplete] = React.useState<Feature[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const { userLocation, getBoundingBox } = useLocation();
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const { navigation } = props;

  const getAutocomplete = React.useCallback(
    debounce(async (searchString: string): Promise<void> => {
      try {
        // get bounding box
        const boundingBox: [number, number][] = getBoundingBox(userLocation);

        // query places
        const featureCollection: AxiosResponse = await axios.get(
          // eslint-disable-next-line max-len
          `https://nominatim.openstreetmap.org/search?q=${searchString}&format=geojson&limit=8&namedetails=1&addressdetails=1&viewbox=${encodeURIComponent(
            boundingBox[0][0],
          )},${encodeURIComponent(boundingBox[0][1])},${encodeURIComponent(
            boundingBox[1][0],
          )},${encodeURIComponent(boundingBox[1][1])}&bounded=0`,
        );

        setAutocomplete((featureCollection.data as FeatureCollection).features);
      } catch (err: unknown) {
        // TODO: implement error handling
        console.log((err as AxiosError).name);
        throw new Error((err as AxiosError).message);
      }
    }, 1000),
    [],
  );

  // fetch following users and set location
  React.useEffect(() => {
    setLoading(true);
    Promise.all([
      getFollowing(jwt.id),
      axios.get(`https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
        userLocation[1],
      )}&lon=${encodeURIComponent(
        userLocation[0],
      )}&format=geojson&limit=8&namedetails=1&addressdetails=1
`),
    ])
      .then((responses: [ApiResponse, AxiosResponse]) => {
        // filter out 'Zeebra' from users eligible to Invite
        const followingUsers: User[] = [];
        responses[0].data.forEach((user: PopulatedFollowingUserRelationship) => {
          if (user.secondaryUserId.username !== 'zeebra') followingUsers.push(user.secondaryUserId);
        });

        setFollowing(followingUsers);
        setLocation({
          type: 'Point',
          coordinates: (responses[1].data as FeatureCollection).features[0].geometry
            .coordinates as [number, number],
          name: (responses[1].data as FeatureCollection).features[0].properties.namedetails.name,
          address: (responses[1].data as FeatureCollection).features[0].properties.display_name,
        });
        setSearch((responses[1].data as FeatureCollection).features[0].properties.namedetails.name);
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <Loading />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader title="INVITE" marginTop={verticalScale(24)} />
      <View style={styles.locationListContainer}>
        <View style={styles.locationListContent}>
          <SearchBar
            placeholder="Search location to invite friends to"
            value={search}
            onValueChange={(text: string) => {
              getAutocomplete(text);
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
      <FlatList
        style={styles.listContainer}
        data={following}
        numColumns={3}
        refreshing={refreshing}
        keyExtractor={(item: User) => item._id}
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
          Promise.all([
            getFollowing(jwt.id),
            axios.get(`https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
              userLocation[1],
            )}&lon=${encodeURIComponent(
              userLocation[0],
            )}&format=geojson&limit=8&namedetails=1&addressdetails=1
`),
          ])
            .then((responses: [ApiResponse, AxiosResponse]) => {
              // filter out 'Zeebra' from users eligible to Invite
              const followingUsers: User[] = [];
              responses[0].data.forEach((user: PopulatedFollowingUserRelationship) => {
                if (user.secondaryUserId.username !== 'zeebra')
                  followingUsers.push(user.secondaryUserId);
              });

              setFollowing(followingUsers);
              setLocation({
                type: 'Point',
                coordinates: (responses[1].data as FeatureCollection).features[0].geometry
                  .coordinates as [number, number],
                name: (responses[1].data as FeatureCollection).features[0].properties.namedetails
                  .name,
                address: (responses[1].data as FeatureCollection).features[0].properties
                  .display_name,
              });
              setSearch(
                (responses[1].data as FeatureCollection).features[0].properties.namedetails.name,
              );
            })
            .catch((err: AxiosError) => {
              console.log(err.message);
            })
            .finally(() => {
              setRefreshing(false);
              RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
            });
        }}
      />
      <View style={styles.inviteButtonContainer}>
        <TouchableOpacity
          style={{
            ...styles.inviteButton,
            backgroundColor: selectedUsers.length ? '#B6465F' : '#7A7A7A',
          }}
          onPress={() => {
            if (!selectedUsers.length) {
              Alert.alert(
                'Oops!',
                'It looks like you forgot to select friends to invite. Select friends by clicking on their avatar, or go to the main search page on the Explore page to add friends.',
                [{ text: 'OK' }],
              );
              return;
            }

            if (!search) {
              Alert.alert(
                'Oops!',
                'It looks like you forgot to select a location. Use the search bar to find a location.',
                [{ text: 'OK' }],
              );
              return;
            }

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
          <Text
            style={{
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              letterSpacing: 1.5,
              color: '#FFFFFF',
            }}
          >
            SEND INVITES
          </Text>

          <InviteIcon size={scaleFont(16)} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default Invite;
