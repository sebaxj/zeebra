import CookieManager from '@react-native-cookies/cookies';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios, { AxiosError, AxiosResponse } from 'axios';
import React from 'react';
import { View, Text, SafeAreaView, StyleSheet, TouchableOpacity, TextInput, FlatList, Image } from 'react-native';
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
});

const renderItem = (item: { id: string; picture: string; data: string | object }): JSX.Element => {
  if (typeof item.data === 'object') {
    return (
      <TouchableOpacity onPress={() => console.log(item.id)}>
        <View style={{ height: 40, alignItems: 'center', padding: 4, flex: 1, flexDirection: 'row' }}>
          <Image
            source={{ uri: `https://cdn.zeebra.app/profile-pictures/${item.picture}-50` }}
            style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#DEDEDE', margin: 6 }}
          />
          <View style={{ flex: 1, flexDirection: 'column' }}>
            <Text style={{ fontSize: 16 }}>{item.data.username}</Text>
            <Text style={{ fontSize: 12, color: 'gray' }}>{item.data.name}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }
  return (
    <TouchableOpacity onPress={() => console.log(item.id)}>
      <View style={{ height: 40, alignItems: 'center', padding: 4, flex: 1, flexDirection: 'row' }}>
        <Text>{item.data}</Text>
      </View>
    </TouchableOpacity>
  );
};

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
  private: boolean;
  verified: boolean;
}

type SearchProps = NativeStackScreenProps<MapStackParamList, 'Search'>;

function Search(props: SearchProps): JSX.Element {
  const [users, setUsers] = React.useState<User[]>([]);
  const [places, setPlaces] = React.useState<Feature[]>([]);
  const [posts, setPosts] = React.useState([]);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [searchResponse, setSearchResponse] = React.useState<{ id: string; picture: string; data: string | object }[]>(
    [],
  );
  const { navigation } = props;

  React.useEffect(() => {
    // create searchResponse for flatList
    const formattedUsers = users.map((user: User) => ({
      id: user._id,
      picture: user.profilePicture,
      data: {
        username: user.username,
        name: `${user.firstName} ${user.lastName}`,
        verified: user.verified,
        following: false,
      },
    }));
    const formattedPlaces = places.map((place) => {
      if (place.properties.type === 'administrative') {
        // place is a city, state, or country
        const dataArr: string[] = [
          place.properties.namedetails.name,
          place.properties.address.state,
          place.properties.address.county,
        ].filter((item) => item !== undefined);
        return {
          id: place.properties.place_id.toString(),
          data: dataArr.join(', '),
        };
      }

      // else, return data as the name, city, and state
      const dataArr: string[] = [
        place.properties.namedetails.name,
        place.properties.address.village,
        place.properties.address.state,
      ].filter((item) => item !== undefined);
      return {
        id: place.properties.place_id.toString(),
        data: dataArr.join(', '),
      };
    });

    setSearchResponse([{ id: 'searchText', data: search }, ...formattedUsers, ...formattedPlaces]);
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
        // TODO: send query to search for followers/following of current user with all users in userResponse
        const userResponse: { data: any; error: any; meta: any } = await searchUsers(query);

        // TODO: query posts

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
              }
              setSearch(newText);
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
