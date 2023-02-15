import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { Component } from 'react';
import { StyleSheet, View } from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import Config from 'react-native-config';
import { useAuth } from '../auth/AuthProvider';
import { getUser } from '../api/zeebra.api';
import Profile from './Profile';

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
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
  },
});

type MyProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'MyProfile'>;

function MyProfile(props: MyProfileProps) {
  const [latitude, setLatitude] = React.useState<number>(37.774929);
  const [longitude, setLongitude] = React.useState<number>(-122.419418);
  const { decodeJWT } = useAuth();
  const [user, setUser] = React.useState<User | null>(null);
  const [focusedPost, setFocusedPost] = React.useState<Post | null>(null);

  React.useEffect(() => {
    // disable telemetry once
    MapboxGL.setTelemetryEnabled(false);
  });

  React.useEffect(() => {
    // get user from api
    getUser(decodeJWT().id)
      .then((response: ApiResponse) => {
        setUser(response.data);
      })
      .catch((error: unknown) => {
        // TODO: handle logging
        console.log(error);
      });
  }, [decodeJWT]);

  return (
    <View style={styles.page}>
      <View style={styles.container}>
        <MapboxGL.MapView
          zoomEnabled
          scaleBarEnabled={false}
          styleURL="mapbox://styles/mapbox/light-v11"
          style={styles.map}
        >
          <MapboxGL.UserLocation
            onUpdate={(location: MapboxGL.Location) => {
              setLatitude(location.coords.latitude);
              setLongitude(location.coords.longitude);
            }}
          />
          <MapboxGL.Camera
            zoomLevel={12}
            animationMode="easeTo"
            centerCoordinate={[
              focusedPost?.location.coordinates[0] || longitude,
              focusedPost?.location.coordinates[1] || latitude,
            ]}
          />
        </MapboxGL.MapView>
        <View style={styles.footer}>
          {user ? (
            <Profile
              key={user._id}
              user={user}
              setFocusedPost={setFocusedPost}
              disableCloseButton
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default MyProfile;
