import React, {Component} from 'react';
import {StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import axios, {AxiosResponse} from 'axios';

MapboxGL.setAccessToken('sk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjdHJjNTI0dTUzem9lazI1Y3U5anMifQ.jrVBH5jTZdK_kqTmib6Oxg');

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
    backgroundColor: 'tomato',
  },
  map: {
    flex: 1,
  },
  searchBox: {
    width: '100%',
    height: 40,
    backgroundColor: 'white',
    color: 'black',
    position: 'absolute',
    top: 40,
  },
});

type Feature = {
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
  };
  bbox: number[];
  geometry: {
    type: string;
    coordinates: number[];
  };
};

type GeoJSONReturnData = {
  type: string;
  licence: string;
  features: Feature[];
};

type ExploreProps = void;

export default class Explore extends Component<
  ExploreProps,
  {
    latitude: number | null;
    longitude: number | null;
    featureCollection: GeoJSONReturnData | null;
    searchActive: boolean;
    searchText: string;
  }
> {
  constructor(props: ExploreProps) {
    super(props);
    this.state = {
      latitude: null,
      longitude: null,
      featureCollection: null,
      searchActive: false,
      searchText: '',
    };
  }

  componentDidMount() {
    MapboxGL.setTelemetryEnabled(false);
  }

  render() {
    // destructuring state assignment
    const {latitude, longitude, featureCollection, searchActive, searchText} = this.state;

    const getFeatures = async (searchString: string): Promise<void> => {
      try {
        const query = searchString.replace(' ', '+');
        const response: AxiosResponse = await axios.get(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=geojson`,
        );
        this.setState({featureCollection: response.data});
      } catch (error: unknown) {
        console.log(error);
      }
    };

    const renderAnnotations = (): JSX.Element => {
      return featureCollection === null ? (
        <View />
      ) : (
        <MapboxGL.ShapeSource id="pointSource" shape={featureCollection}>
          <MapboxGL.HeatmapLayer id="pointHeatmap" sourceID="pointSource" />
          {/*<MapboxGL.CircleLayer id="point" style={{circleColor: 'red', circleRadius: 10}} /> */}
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

    const searchBox = (): JSX.Element => {
      return searchActive ? (
        <View style={{position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1}}>
          <TextInput
            maxLength={40}
            style={styles.searchBox}
            placeholder="Search"
            onChangeText={(newText: string) => this.setState({searchText: newText})}
            value={searchText}
            autoComplete="street-address"
            enablesReturnKeyAutomatically
            onSubmitEditing={() => getFeatures(searchText)}
          />
        </View>
      ) : (
        <View style={{position: 'absolute', top: 40, right: 40, zIndex: 1}}>
          <TouchableOpacity
            style={{position: 'absolute', top: 40, right: 40, zIndex: 1}}
            onPress={() => this.setState({searchActive: true})}>
            <Text>Get Features</Text>
          </TouchableOpacity>
        </View>
      );
    };

    return (
      <View style={styles.page}>
        <View style={styles.container}>
          {searchBox()}
          <TouchableOpacity
            style={{position: 'absolute', top: 40, left: 40, zIndex: 1}}
            onPress={() => this.setState({searchActive: false, searchText: '', featureCollection: null})}>
            <Text>Cancel</Text>
          </TouchableOpacity>
          <MapboxGL.MapView
            zoomEnabled
            scaleBarEnabled={false}
            styleURL="mapbox://styles/mapbox/light-v11"
            style={styles.map}>
            <MapboxGL.UserLocation
              onUpdate={(location: MapboxGL.Location) => {
                this.setState({latitude: location.coords.latitude, longitude: location.coords.longitude});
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
