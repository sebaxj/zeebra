import CookieManager from '@react-native-cookies/cookies';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios, { AxiosError, AxiosResponse } from 'axios';
import React from 'react';
import { View, Text, SafeAreaView, StyleSheet, TouchableOpacity, TextInput, FlatList, Image } from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { searchUsers } from '../api/zeebra.api';
import { MapStackParamList } from '../types/cameraStack.types';

// debouncer function
const debounce = (callback: (...args: string[]) => Promise<void>, delay: number) => {
  let timeOutId: NodeJS.Timeout;
  return (...args: string[]) => {
    if (timeOutId) clearTimeout(timeOutId);
    timeOutId = setTimeout(() => callback(...args), delay);
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  searchContainer: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DEDEDE',
    paddingBottom: 6,
  },
  searchBox: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#DEDEDE',
    borderRadius: 12,
    marginRight: 10,
  },
  searchTextInput: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  searchContent: {
    flex: 1,
  },
  listItemContainer: {
    marginVertical: 4,
  },
  listItem: {
    height: 40,
    alignItems: 'center',
    padding: 4,
    flex: 1,
    flexDirection: 'row',
  },
  userProfilePicture: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DEDEDE',
    marginHorizontal: 6,
  },
});

interface Feature {
  type: string;
  properties: {
    place_id: number;
    osm_id: number;
    osm_type: string;
    display_name: string;
    place_rank: number;
    category: string;
    type: string;
    importance: number;
    icon: string;
    address: {
      amenity: string;
      house_number: string;
      road: string;
      village: string;
      county: string;
      state: string;
      'ISO3166-2-lvl4': string;
      postcode: string;
      country: string;
      country_code: string;
    };
    namedetails: {
      name: string;
      'name:en': string;
      alt_name: string;
      old_name: string;
    };
  };
  bbox: number[];
  geometry: {
    type: string;
    coordinates: number[];
  };
}

interface User {
  _id: string;
  profilePicture: string;
  username: string;
  firstName: string;
  lastName: string;
  following: boolean;
  verified: boolean;
}

const renderItem = (item: {
  id: string;
  picture?: string;
  type: string;
  data: Feature | User | string;
}): JSX.Element => {
  if (item.type === 'searchText') {
    if (item.data === '') return <View />;
    return (
      <TouchableOpacity style={styles.listItemContainer} onPress={() => console.log(`search posts for ${item.data}`)}>
        <View style={styles.listItem}>
          <FontAwesome5 style={{ marginHorizontal: 6 }} name="search-location" color="gray" size={30} />
          <Text>{`Search posts for '${item.data}'...`}</Text>
        </View>
      </TouchableOpacity>
    );
  }
  if (item.type === 'user') {
    return (
      <TouchableOpacity style={styles.listItemContainer} onPress={() => console.log(item)}>
        <View style={styles.listItem}>
          <Image
            source={{ uri: `https://cdn.zeebra.app/profile-pictures/${item.picture}-50` }}
            style={styles.userProfilePicture}
          />
          <View style={{ flex: 1, flexDirection: 'column' }}>
            <Text style={{ fontSize: 16 }}>{item.data.username}</Text>
            <Text style={{ fontSize: 12, color: 'gray' }}>{`${item.data.firstName} ${item.data.lastName}`}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  // return place item
  let displayName: string;
  if ((item.data as Feature).properties.type === 'administrative') {
    // place is a city, state, or country
    const dataArr: string[] = [
      (item.data as Feature).properties.namedetails.name,
      (item.data as Feature).properties.address.state,
      (item.data as Feature).properties.address.county,
    ].filter((entry) => entry !== undefined);
    displayName = dataArr.join(', ');
  } else {
    // else, return data as the name, city, and state
    const dataArr: string[] = [
      (item.data as Feature).properties.namedetails.name,
      (item.data as Feature).properties.address.village,
      (item.data as Feature).properties.address.state,
    ].filter((entry) => entry !== undefined);
    displayName = dataArr.join(', ');
  }

  return (
    <TouchableOpacity style={styles.listItemContainer} onPress={() => console.log(item.data)}>
      <View style={styles.listItem}>
        <Ionicons style={{ marginHorizontal: 6 }} name="location-outline" size={30} />
        <Text>{displayName}</Text>
      </View>
    </TouchableOpacity>
  );
};

type SearchProps = NativeStackScreenProps<MapStackParamList, 'Search'>;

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
        following: user.following,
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

        // query places
        const placesResponse: AxiosResponse = await axios.get(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=geojson&limit=4&namedetails=1&addressdetails=1`,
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
    }, 600),
    [],
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <TextInput
            style={styles.searchTextInput}
            maxLength={40}
            placeholder="Search"
            onChangeText={(newText) => {
              if (newText.length > 3) {
                getAutocomplete(newText);
                setSearch(newText);
              } else {
                setUsers([]);
                setPlaces([]);
                setSearch(newText);
              }
            }}
            value={search}
            enablesReturnKeyAutomatically
          />
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Map')}>
          <Text>Cancel</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.searchContent}>
        <FlatList data={searchResponse} renderItem={({ item }) => renderItem(item)} keyExtractor={(item) => item.id} />
      </View>
    </SafeAreaView>
  );
}

export default Search;
