import { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios, { AxiosError, AxiosResponse } from 'axios';
import React from 'react';
import {
  View,
  Text,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { Avatar } from 'react-native-ios-kit';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { searchPosts, searchUsers } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import debounce from '../util/Debounce';
import { useLocation } from './LocationProvider';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: horizontalScale(10),
    borderBottomWidth: moderateScale(1),
    borderBottomColor: '#DEDEDE',
    paddingBottom: verticalScale(15),
    marginVertical: verticalScale(10),
    gap: horizontalScale(10),
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    borderWidth: moderateScale(1),
    borderColor: '#DEDEDE',
    borderRadius: moderateScale(6),
    backgroundColor: '#DEDEDE',
  },
  searchTextInput: {
    width: '100%',
    height: verticalScale(40),
    color: '#565656',
    fontFamily: 'SpaceGrotesk-Regular',
  },
  searchContent: {
    flex: 1,
  },
  listItemContainer: {
    marginVertical: verticalScale(4),
  },
  listItem: {
    alignItems: 'center',
    paddingHorizontal: horizontalScale(4),
    paddingVertical: verticalScale(4),
    flex: 1,
    flexDirection: 'row',
  },
});

type SearchProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Search'>;

function Search(props: SearchProps): JSX.Element {
  const [users, setUsers] = React.useState<User[]>([]);
  const [places, setPlaces] = React.useState<Feature[]>([]);
  const [posts, setPosts] = React.useState([]);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [searchResponse, setSearchResponse] = React.useState<
    { id: string; picture?: string; type: string; data: Feature | User | string }[]
  >([]);
  const { navigation } = props;
  const { userLocation, getBoundingBox } = useLocation();

  React.useEffect(() => {
    // create searchResponse for flatList
    const formattedUsers = users.map((user: User) => ({
      id: user._id,
      picture: user.profilePicture,
      type: 'user',
      data: {
        _id: user._id,
        profilePicture: user.profilePicture,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        private: user.private,
        verified: user.verified,
      },
    }));
    const formattedPlaces = places.map((place: Feature) => {
      return {
        id: place.properties.place_id.toString(),
        type: 'place',
        data: place,
      };
    });

    if (search.length === 0) {
      setSearchResponse([]);
    } else {
      setSearchResponse([
        { id: 'searchText', type: 'searchText', data: search },
        ...formattedUsers,
        ...formattedPlaces,
      ]);
    }
  }, [users, places, search]);

  // wrap function to get geocoded autocomplete data in useCallback to memoize
  const getAutocomplete = React.useCallback(
    debounce(async (searchString: string): Promise<void> => {
      try {
        const query = searchString.replace(' ', '+');

        // get bounding box
        const boundingBox: [number, number][] = getBoundingBox(userLocation);

        // query places
        const placesResponse: AxiosResponse = await axios.get(
          // eslint-disable-next-line max-len
          `https://nominatim.openstreetmap.org/search?q=${query}&format=geojson&limit=8&namedetails=1&addressdetails=1&viewbox=${encodeURIComponent(
            boundingBox[0][0],
          )},${encodeURIComponent(boundingBox[0][1])},${encodeURIComponent(
            boundingBox[1][0],
          )},${encodeURIComponent(boundingBox[1][1])}&bounded=0`,
        );

        // query users
        const userResponse: { data: any; error: any; meta: any } = await searchUsers(query);

        setUsers(userResponse.data);
        setPlaces(placesResponse.data.features);
      } catch (err: unknown) {
        // TODO: add logging
        if (typeof err === 'string') {
          setError(err);
        } else {
          setError((err as AxiosError).response?.data?.error);
        }
      }
    }, 500),
    [],
  );

  const renderItem = (item: {
    id: string;
    picture?: string;
    type: string;
    data: Feature | User | string;
  }): JSX.Element => {
    if (item.type === 'searchText') {
      {
        /* if (item.data === '') return <View />;
      return (
        <TouchableOpacity
          style={styles.listItemContainer}
          onPress={() => {
            // search posts for tags
            searchPosts(`filter=${(item.data as string).toLowerCase().replace(' ', '+')}`).then(
              (response: ApiResponse) => {
                if (response.data.length === 0) {
                  Alert.alert('No results found', 'Try searching for something else', [
                    { text: 'OK' },
                  ]);
                  return;
                }
                navigation.navigate('Map', { postsFromSearch: response.data });
              },
            );
          }}
        >
          <View style={styles.listItem}>
            <FontAwesome5
              style={{ marginHorizontal: horizontalScale(6) }}
              name="search-location"
              color="gray"
              size={scaleFont(30)}
            />
            <Text>{`Search posts for '${item.data}'...`}</Text>
          </View>
        </TouchableOpacity>
      ); */
      }
      return <View />;
    }
    if (item.type === 'user') {
      return (
        <TouchableOpacity
          style={styles.listItemContainer}
          onPress={() => {
            searchPosts(`user=${(item.data as User)._id}`)
              .then((response: ApiResponse) => {
                navigation.navigate('Map', {
                  user: item.data as User,
                  postsFromSearch: response.data,
                });
              })
              .catch((err: unknown) => {
                // TODO: handle errors
                console.log(err);
              });
          }}
        >
          <View style={styles.listItem}>
            <View style={{ marginHorizontal: horizontalScale(6) }}>
              <Avatar
                size={moderateScale(32)}
                url={`https://cdn.zeebra.app/profile-pictures/${item.picture}-50`}
              />
            </View>
            <View style={{ flex: 1, flexDirection: 'column' }}>
              <Text style={{ fontSize: scaleFont(16), fontFamily: 'SpaceGrotesk-Regular' }}>
                {(item.data as User).username}
              </Text>
              <Text
                style={{
                  fontSize: scaleFont(12),
                  color: '#808080',
                  fontFamily: 'SpaceGrotesk-Regular',
                }}
              >{`${(item.data as User).firstName} ${(item.data as User).lastName}`}</Text>
            </View>
          </View>
        </TouchableOpacity>
      );
    }

    /*
    // return place item
    let displayName: string;
    if ((item.data as Feature).properties.type === 'administrative') {
      // place is a city, state, or country
      const dataArr: string[] = [
        (item.data as Feature).properties.namedetails.name,
        (item.data as Feature).properties.address.county,
        (item.data as Feature).properties.address.state,
      ].filter((entry) => entry !== undefined);
      displayName = dataArr.join(', ');
    } else {
      // else, return data as the name, city, and state
      const dataArr: string[] = [
        (item.data as Feature).properties.namedetails.name,
        (item.data as Feature).properties.address.village ||
          (item.data as Feature).properties.address.county,
        (item.data as Feature).properties.address.state,
      ].filter((entry) => entry !== undefined);
      displayName = dataArr.join(', ');
    }

    return (
      <TouchableOpacity
        style={styles.listItemContainer}
        onPress={() => {
          // search posts for location
          searchPosts(
            `longitude=${encodeURIComponent(
              (item.data as Feature).geometry.coordinates[0],
            )}&latitude=${encodeURIComponent((item.data as Feature).geometry.coordinates[1])}`,
          ).then((response: ApiResponse) => {
            // navigate to map with coordinates as data, and send posts
            navigation.navigate('Map', {
              postsFromSearch: response.data,
              coordinates: [
                (item.data as Feature).geometry.coordinates[0],
                (item.data as Feature).geometry.coordinates[1],
              ],
            });
          });
        }}
      >
        <View style={styles.listItem}>
          <Ionicons
            style={{ marginHorizontal: horizontalScale(6) }}
            name="location-outline"
            size={scaleFont(30)}
          />
          <Text>{displayName}</Text>
        </View>
      </TouchableOpacity>
    );
      */
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <FontAwesome
            size={moderateScale(20)}
            style={{ marginHorizontal: horizontalScale(10) }}
            name="search"
            color="#A6A6A6"
          />
          <TextInput
            style={styles.searchTextInput}
            maxLength={40}
            placeholder="Search users"
            placeholderTextColor="#A6A6A6"
            onChangeText={(newText) => {
              if (newText.length > 2) {
                getAutocomplete(newText);
                setSearch(newText);
              } else {
                setUsers([]);
                setPlaces([]);
                setSearch(newText);
              }
            }}
            value={search}
          />
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Map')}>
          <Text style={{ fontFamily: 'SpaceGrotesk-Regular' }}>Cancel</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.searchContent}>
        <FlatList
          data={searchResponse}
          renderItem={({ item }) => renderItem(item)}
          keyExtractor={(item) => item.id}
        />
      </View>
    </SafeAreaView>
  );
}

export default Search;
