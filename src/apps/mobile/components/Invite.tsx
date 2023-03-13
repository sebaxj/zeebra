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
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { SearchBar } from 'react-native-ios-kit';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getFollowing } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import debounce from '../util/Debounce';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  userContainer: {
    alignItems: 'center',
    gap: horizontalScale(2),
    marginVertical: horizontalScale(8),
    marginHorizontal: horizontalScale(12),
  },
  listContainer: {
    marginHorizontal: horizontalScale(14),
    marginTop: verticalScale(60),
  },
  userAvatar: {
    width: horizontalScale(86),
    height: horizontalScale(86),
    borderRadius: horizontalScale(43),
  },
  inviteButton: {
    backgroundColor: '#EC555E',
    shadowColor: '#000000',
    shadowOpacity: 0.8,
    shadowRadius: 2,
    shadowOffset: {
      height: 1,
      width: 1,
    },
    paddingVertical: verticalScale(12),
    paddingHorizontal: horizontalScale(10),
    flexDirection: 'row',
    gap: horizontalScale(6),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: moderateScale(6),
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
    position: 'absolute',
  },
  locationList: {
    backgroundColor: '#FFFFFF',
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
    setLocation: (location: GeoJSONPoint & { properties: { name: string } }) => void;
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
            properties: { name: item.properties.namedetails.name },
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
        <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}>
          {user.firstName}
        </Text>
        <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
          @{user.username}
        </Text>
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

type InviteProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Invite'>;

function Invite(props: InviteProps): JSX.Element {
  const [following, setFollowing] = React.useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = React.useState<User[]>([]);
  const [location, setLocation] = React.useState<GeoJSONPoint & { properties: { name: string } }>();
  const [search, setSearch] = React.useState('');
  const [autocomplete, setAutocomplete] = React.useState<Feature[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const { decodeJWT } = useAuth();
  const { navigation } = props;

  const getAutocomplete = React.useCallback(
    debounce(async (searchString: string): Promise<void> => {
      try {
        const featureCollection: AxiosResponse = await axios.get(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            searchString,
          )}&format=geojson&limit=8&namedetails=1&addressdetails=1`,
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

  // fetch following users
  React.useEffect(() => {
    setLoading(true);
    getFollowing(decodeJWT().id)
      .then((response: ApiResponse) => {
        setFollowing(
          response.data.map((user: PopulatedFollowingUserRelationship) => user.secondaryUserId),
        );
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <Loading />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.locationListContainer}>
        <SearchBar
          placeholder="Search location to invite friends to"
          value={search}
          onValueChange={(text: string) => {
            getAutocomplete(text);
            setSearch(text);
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
      <FlatList
        style={styles.listContainer}
        data={following}
        numColumns={3}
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
      />
      <View style={styles.inviteButtonContainer}>
        <TouchableOpacity
          style={styles.inviteButton}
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
              selectedUsers,
              location: location as GeoJSONPoint & { properties: { name: string } },
            });
          }}
        >
          <Text
            style={{ fontSize: scaleFont(20), fontFamily: 'SpaceGrotesk-Bold', color: '#FFFFFF' }}
          >
            Send Invites
          </Text>
          <FontAwesome name="send" size={scaleFont(18)} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default Invite;
