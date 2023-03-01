import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { Component } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Avatar } from 'react-native-ios-kit';
import MapboxGL from '@rnmapbox/maps';
import Config from 'react-native-config';
import { useAuth } from '../auth/AuthProvider';
import { getUser, searchPosts } from '../api/zeebra.api';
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
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
  },
});

function MapPin({ post, onClick }: { post: PopulatedPost; onClick: () => void }): JSX.Element {
  return (
    <MapboxGL.MarkerView coordinate={post.location.coordinates} allowOverlap>
      <TouchableOpacity onPress={() => onClick()}>
        <View
          style={{
            height: verticalScale(40),
            width: horizontalScale(40),
            borderWidth: 1,
            borderColor: '#EC555E',
            backgroundColor: '#FFFFFF',
            borderRadius: moderateScale(40),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Avatar
            style={{ height: '100%', width: '100%' }}
            url={`https://cdn.zeebra.app/profile-pictures/${post.owner.profilePicture}-50`}
          />
        </View>
      </TouchableOpacity>
    </MapboxGL.MarkerView>
  );
}

type MyProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'MyProfile'>;

function MyProfile(props: MyProfileProps) {
  const [latitude, setLatitude] = React.useState<number>(37.774929);
  const [longitude, setLongitude] = React.useState<number>(-122.419418);
  const { decodeJWT } = useAuth();
  const [user, setUser] = React.useState<User | null>(null);
  const [posts, setPosts] = React.useState<JSX.Element[]>([]);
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

    searchPosts(`user=${decodeJWT().id}`)
      .then((response: ApiResponse) => {
        setPosts(
          response.data.map((post: PopulatedPost) => (
            <MapPin key={post._id} post={post} onClick={() => {}} />
          )),
        );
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
          logoEnabled={false}
          pitchEnabled={false}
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
            zoomLevel={8}
            animationMode="easeTo"
            centerCoordinate={[
              focusedPost?.location.coordinates[0] || longitude,
              focusedPost?.location.coordinates[1] || latitude,
            ]}
          />
          {posts}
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
