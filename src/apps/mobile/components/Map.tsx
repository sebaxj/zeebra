import React, { Component } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import axios, { AxiosResponse } from 'axios';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Config from 'react-native-config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CookieManager from '@react-native-cookies/cookies';
import { login } from '../api/zeebra.api';
import { MapStackParamList } from '../types/cameraStack.types';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

MapboxGL.setAccessToken(Config.MAPBOX_SECRET_KEY as string);

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5FCFF',
  },
  container: {
    height: '100%',
    width: '100%',
    backgroundColor: 'white',
  },
  map: {
    flex: 1,
  },
  searchBoxContainer: {
    backgroundColor: '#F5FCFF',
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'column',
    marginLeft: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DEDEDE',
    height: 40,
  },
  searchBox: {
    color: 'black',
    flex: 1,
    marginLeft: 10,
    height: 35,
  },
  header: {
    position: 'absolute',
    top: 40,
    width: '100%',
    zIndex: 1,
  },
  searchActive: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    maxHeight: 40,
    marginTop: 10,
    marginLeft: 20,
    marginRight: 20,
  },
  searchBarDropdown: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
  },
  searchInactive: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    maxHeight: 40,
    margin: 10,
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

interface FeatureGeocoding {
  type: string;
  properties: {
    geocoding: {
      type: string;
      label: string;
      name: string;
      admin: any;
    };
  };
  geometry: {
    type: string;
    coordinates: number[];
  };
}

interface GeoJSONReturnData {
  type: string;
  licence: string;
  features: Feature[];
}

type MapProps = NativeStackScreenProps<MapStackParamList, 'Map'>;

export default class Map extends Component<
  MapProps,
  {
    latitude: number | null;
    longitude: number | null;
    featureCollection: GeoJSONReturnData | null;
    searchActive: boolean;
    searchText: string;
    autoCompleteData: [{ title: 'users'; data: string[] }, { title: 'places'; data: string[] }];
    autoCompleteDropdown: boolean;
  }
> {
  /* eslint-disable */
  // debouncer function
  debounce = (callback: (...args: string[]) => Promise<void>, delay: number) => {
    let timeOutId: number;
    return (...args: string[]) => {
      if (timeOutId) clearTimeout(timeOutId);
      timeOutId = setTimeout(() => callback(...args), delay);
    };
  };
  /* eslint-enable */

  // function to get geocoded autocomplete data
  getAutocomplete = async (searchString: string): Promise<void> => {
    try {
      CookieManager.clearAll();
      const query = searchString.replace(' ', '+');
      // get JWT
      let jwt: string | null = await AsyncStorage.getItem('jwt');
      if (jwt === null) {
        await login();
        jwt = await AsyncStorage.getItem('jwt');
        if (jwt === null) throw new Error('No JWT found');
      }

      const placesResponse: AxiosResponse = await axios.get(
        `https://nominatim.openstreetmap.org/search?q=${query}&format=geojson&limit=4&namedetails=1`,
      );
      const usersResponse: AxiosResponse = await axios.get(Config.API_BASE_URL + `/user/search?q=${query}`, {
        headers: { Cookie: jwt },
      });
      const { autoCompleteData } = this.state;
      const newAutoCompleteData = autoCompleteData;
      newAutoCompleteData[1].data = placesResponse.data.features.map(
        (feature: Feature) => feature.properties.display_name,
      );
      newAutoCompleteData[0].data = usersResponse.data.data.map((user: any) => user.username);
      this.setState({ autoCompleteData: newAutoCompleteData });
    } catch (error: unknown) {
      // TODO: add logging
      console.log(error);
    }
  };

  // debounced function wrapper to get geocoded autocomplete data
  debouncedGetAutocomplete = this.debounce(this.getAutocomplete, 500);

  constructor(props: MapProps) {
    super(props);
    this.state = {
      latitude: null,
      longitude: null,
      featureCollection: null,
      searchActive: false,
      searchText: '',
      autoCompleteData: [
        {
          title: 'users',
          data: [],
        },
        {
          title: 'places',
          data: [],
        },
      ],
      autoCompleteDropdown: false,
    };
  }

  componentDidMount() {
    MapboxGL.setTelemetryEnabled(false);
  }

  render() {
    // destructuring state assignment
    const { latitude, longitude, featureCollection, searchActive, searchText, autoCompleteData, autoCompleteDropdown } =
      this.state;

    const { navigation } = this.props;

    const getFeatures = async (searchString: string): Promise<void> => {
      try {
        const query = searchString.replace(' ', '+');
        const response: AxiosResponse = await axios.get(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=geojson`,
        );
        this.setState({ featureCollection: response.data });
      } catch (error: unknown) {
        // TODO: add logging
        console.log(error);
      }
    };

    const renderAnnotations = (): JSX.Element => {
      return featureCollection === null ? (
        <View />
      ) : (
        <MapboxGL.ShapeSource id="pointSource" shape={featureCollection}>
          <MapboxGL.HeatmapLayer id="pointHeatmap" sourceID="pointSource" style={{ heatmapRadius: 60 }} />
          {/* <MapboxGL.CircleLayer id="point" style={{circleColor: 'red', circleRadius: 10}} /> */}
        </MapboxGL.ShapeSource>
      );
    };

    const getCenterCoordinates = (): [number, number] => {
      // if a search is active, return the center of the search results
      if (featureCollection?.features[0] != null) {
        return [
          featureCollection.features[0].geometry.coordinates[0],
          featureCollection.features[0].geometry.coordinates[1],
        ];
      }

      // else return the user's current location
      if (latitude != null && longitude != null) {
        return [longitude, latitude];
      }

      // else return the default coordinates
      return [-122.419418, 37.774929];
    };

    const autoCompleteList = (): JSX.Element => {
      return autoCompleteDropdown ? (
        <KeyboardAvoidingView
          style={{ marginRight: 20, marginLeft: 50, borderRadius: 20 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <SectionList
            sections={autoCompleteData}
            keyExtractor={(item, index) => item + index}
            renderItem={({ item }) => (
              <View style={{ flex: 1, backgroundColor: '#F5FCFF' }}>
                <TouchableOpacity
                  onPress={() => {
                    Keyboard.dismiss();
                    this.setState({ autoCompleteDropdown: false });
                    getFeatures(item);
                  }}
                >
                  <Text
                    style={{
                      padding: 2,
                      marginVertical: 2,
                      fontSize: 16,
                      color: 'black',
                    }}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            renderSectionHeader={({ section: { title } }) => (
              <Text
                style={{
                  backgroundColor: '#F5FCFF',
                  fontSize: 20,
                  color: '#808080',
                  padding: 4,
                  elevation: 4,
                }}
              >
                {title}
              </Text>
            )}
          />
        </KeyboardAvoidingView>
      ) : (
        <View />
      );
    };

    const searchBox = (): JSX.Element => {
      return searchActive ? (
        <View style={styles.header}>
          <View style={styles.searchBarDropdown}>
            <View style={styles.searchActive}>
              <MaterialIcons
                name="cancel"
                size={30}
                onPress={() =>
                  this.setState({
                    searchActive: false,
                    searchText: '',
                    featureCollection: null,
                    autoCompleteDropdown: false,
                  })
                }
              />
              <View style={styles.searchBoxContainer}>
                <TextInput
                  maxLength={40}
                  style={styles.searchBox}
                  placeholder="Search"
                  keyboardType="default"
                  onChangeText={(newText: string) => {
                    if (newText.length > 4) {
                      // query geocoding api and get autocomplete results
                      this.debouncedGetAutocomplete(newText);
                    }
                    if (newText.length === 0) {
                      this.setState({
                        autoCompleteData: [
                          {
                            title: 'users',
                            data: [],
                          },
                          {
                            title: 'places',
                            data: [],
                          },
                        ],
                        searchText: newText,
                      });
                    } else {
                      this.setState({ searchText: newText });
                    }
                  }}
                  onFocus={() => this.setState({ autoCompleteDropdown: true })}
                  value={searchText}
                  textContentType="fullStreetAddress"
                  enablesReturnKeyAutomatically
                  onEndEditing={() => this.setState({ autoCompleteDropdown: false })}
                  onSubmitEditing={() => {
                    getFeatures(searchText);
                  }}
                />
              </View>
            </View>
            {autoCompleteList()}
          </View>
        </View>
      ) : (
        <View style={styles.header}>
          <View style={styles.searchInactive}>
            <FontAwesome name="search" size={30} color="black" onPress={() => navigation.navigate('Search')} />
          </View>
        </View>
      );
    };

    return (
      <View style={styles.page}>
        <View style={styles.container}>
          {searchBox()}
          <MapboxGL.MapView
            zoomEnabled
            scaleBarEnabled={false}
            styleURL="mapbox://styles/mapbox/light-v11"
            style={styles.map}
          >
            <MapboxGL.UserLocation
              onUpdate={(location: MapboxGL.Location) => {
                this.setState({ latitude: location.coords.latitude, longitude: location.coords.longitude });
              }}
            />
            <MapboxGL.Camera zoomLevel={12} animationMode="easeTo" centerCoordinate={getCenterCoordinates()} />
            {renderAnnotations()}
          </MapboxGL.MapView>
        </View>
      </View>
    );
  }
}
