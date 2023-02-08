import React, { Component } from 'react';
import { StyleSheet, View } from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Config from 'react-native-config';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Profile from './Profile';

MapboxGL.setAccessToken(Config.MAPBOX_SECRET_KEY as string);

const user: User = {
  _id: '63e053919952420d0bfb7571',
  profilePicture: 'default',
  username: 'sebastian',
  firstName: 'Sebastian',
  lastName: 'James',
  private: false,
  verified: false,
};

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
  header: {
    position: 'absolute',
    top: 40,
    width: '100%',
    zIndex: 1,
  },
  searchIcon: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    maxHeight: 40,
    margin: 10,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
  },
});

type MapProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Map'>;

export default class Map extends Component<MapProps, { latitude: number | null; longitude: number | null }> {
  constructor(props: MapProps) {
    super(props);
    this.state = {
      latitude: null,
      longitude: null,
    };
  }

  componentDidMount() {
    MapboxGL.setTelemetryEnabled(false);
  }

  render() {
    // destructuring state assignment
    const { latitude, longitude } = this.state;
    const { navigation } = this.props;

    /*
    const renderAnnotations = (): JSX.Element => {
      return (
        <MapboxGL.ShapeSource id="pointSource" shape={featureCollection}>
          <MapboxGL.HeatmapLayer id="pointHeatmap" sourceID="pointSource" style={{ heatmapRadius: 60 }} />
          <MapboxGL.CircleLayer id="point" style={{ circleColor: 'red', circleRadius: 10 }} />
        </MapboxGL.ShapeSource>
      );
    };
    */

    const getCenterCoordinates = (): [number, number] => {
      // if a search is active, return the center of the search results
      if (false) {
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

    return (
      <View style={styles.page}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.searchIcon}>
              <FontAwesome name="search" size={30} color="black" onPress={() => navigation.navigate('Search')} />
            </View>
          </View>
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
          </MapboxGL.MapView>
          <View style={styles.footer}>
            <Profile user={user} onCancel={() => console.log('cancel')} />
          </View>
        </View>
      </View>
    );
  }
}
