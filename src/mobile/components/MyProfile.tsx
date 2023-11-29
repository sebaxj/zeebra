import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Avatar } from 'react-native-ios-kit';
import MapboxGL from '@rnmapbox/maps';
import Config from 'react-native-config';
import { getUser, searchPosts } from '../api/zeebra.api';
import Profile from './Profile';
import { horizontalScale, moderateScale, verticalScale } from '../util/Metrics';
import { useLocation } from './LocationProvider';
import { useAppSelector } from '../redux/hooks';

MapboxGL.setAccessToken(Config.MAPBOX_SECRET_KEY as string);

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F8FF',
  },
  container: {
    height: '100%',
    width: '100%',
    backgroundColor: '#F8F8FF',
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
      <TouchableOpacity onPress={onClick}>
        <View
          style={{
            borderWidth: 3,
            borderColor: '#EC555E',
            borderRadius: moderateScale(40),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Avatar
            style={{ height: horizontalScale(40), width: horizontalScale(40) }}
            url={`https://cdn.zeebra.app/profile-pictures/${post.owner.profilePicture}-50`}
          />
        </View>
      </TouchableOpacity>
    </MapboxGL.MarkerView>
  );
}

type MyProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'MyProfile'>;

function MyProfile(props: MyProfileProps) {
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const { userLocation, setUserLocation } = useLocation();
  const [user, setUser] = React.useState<User | null>(null);
  const [posts, setPosts] = React.useState<PopulatedPost[]>([]);
  const [pins, setPins] = React.useState<JSX.Element[]>([]);
  const camera = React.useRef<MapboxGL.Camera>(null);
  const flatlist = React.useRef<FlatList<PopulatedPost>>(null);

  React.useEffect(() => {
    // disable telemetry once
    MapboxGL.setTelemetryEnabled(false);
  }, []);

  React.useEffect(() => {
    // get user from api
    getUser(jwt.id)
      .then((response: ApiResponse) => {
        setUser(response.data);
      })
      .catch((error: unknown) => {
        // TODO: handle logging
        console.log(error);
      });

    searchPosts(`user=${jwt.id}`)
      .then((response: ApiResponse) => {
        setPosts(response.data);
      })
      .catch((error: unknown) => {
        // TODO: handle logging
        console.log(error);
      });
  }, []);

  // when posts change, update pins
  React.useEffect(() => {
    setPins(
      posts.map((post: PopulatedPost, index: number) => (
        <MapPin
          key={post._id}
          post={post}
          onClick={() => flatlist.current?.scrollToIndex({ index, animated: false })}
        />
      )),
    );
  }, [posts]);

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
          onDidFinishLoadingMap={() =>
            camera.current?.setCamera({
              centerCoordinate: userLocation,
              zoomLevel: 12,
              animationMode: 'easeTo',
            })
          }
        >
          <MapboxGL.UserLocation />
          <MapboxGL.Camera followUserLocation={false} ref={camera} />
          {pins}
        </MapboxGL.MapView>
        <View style={styles.footer}>
          {user && (
            <Profile
              key={user._id}
              flatlistRef={flatlist}
              posts={posts}
              user={user}
              setFocusedPost={camera.current?.setCamera}
              disableCloseButton
              onRefresh={() => {
                searchPosts(`user=${jwt.id}`)
                  .then((response: ApiResponse) => {
                    setPosts(response.data);
                  })
                  .catch((error: unknown) => {
                    // TODO: handle logging
                    console.log(error);
                  });
              }}
            />
          )}
        </View>
      </View>
    </View>
  );
}

export default MyProfile;
