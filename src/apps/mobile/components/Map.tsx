import React, { Component } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Config from 'react-native-config';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Profile from './Profile';
import { horizontalScale, moderateScale, verticalScale } from '../util/Metrics';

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
  header: {
    position: 'absolute',
    top: verticalScale(40),
    width: '100%',
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: horizontalScale(20),
    paddingVertical: verticalScale(10),
  },
  searchIcon: {},
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
  },
  inviteButton: {
    width: horizontalScale(30),
    height: verticalScale(30),
    borderRadius: moderateScale(30),
    backgroundColor: '#000000',
    shadowColor: '#000000',
    shadowOpacity: 0.8,
    shadowRadius: 2,
    shadowOffset: {
      height: 1,
      width: 1,
    },
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteButtonIcon: {},
});

type MapProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Map'>;

export default class Map extends Component<
  MapProps,
  { latitude: number | null; longitude: number | null; focusedPost?: Post }
> {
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

  /**
   * Function to set focusedPost state
   * @param {Post} post
   */
  setFocusedPost = (post: Post) => {
    this.setState({
      focusedPost: post,
      latitude: post.location.coordinates[1],
      longitude: post.location.coordinates[0],
    });
  };

  render() {
    // destructuring state assignment
    const { latitude, longitude } = this.state;
    const {
      route: { params },
      navigation,
    } = this.props;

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

    const renderProfile = (): JSX.Element => {
      return params ? (
        <View style={styles.footer}>
          <Profile
            key={(params.data as User)._id}
            user={params.data as User}
            setFocusedPost={this.setFocusedPost}
          />
        </View>
      ) : (
        <View />
      );
    };

    return (
      <View style={styles.page}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.inviteButton}
              onPress={() => navigation.navigate('Invite')}
            >
              <FontAwesome name="send" size={20} color="white" style={styles.inviteButtonIcon} />
            </TouchableOpacity>
            <View style={styles.searchIcon}>
              <FontAwesome
                name="search"
                size={30}
                color="black"
                onPress={() => navigation.navigate('Search')}
              />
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
                this.setState({
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                });
              }}
            />
            <MapboxGL.Camera
              zoomLevel={12}
              animationMode="easeTo"
              centerCoordinate={getCenterCoordinates()}
            />
          </MapboxGL.MapView>
          {renderProfile()}
        </View>
      </View>
    );
  }
}
