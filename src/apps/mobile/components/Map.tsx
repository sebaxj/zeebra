import React from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Config from 'react-native-config';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import OneSignal from 'react-native-onesignal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import Profile from './Profile';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import OnboardingModal from './OnboardingModal';
import { AddFriends, Back, Notification, Search } from './icons';
import Event from './Event';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { LocationState, setUserLocation } from '../redux/features/locationSlice';
import { useSearchPostsQuery, useUpdateUserMutation } from '../redux/features/apiSlice';
import PostsModal from './PostsModal';

MapboxGL.setAccessToken(Config.MAPBOX_SECRET_KEY as string);

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  mapPin: {
    borderWidth: 3,
    borderColor: '#EC555E',
    borderRadius: moderateScale(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPinImage: {
    height: moderateScale(40),
    width: moderateScale(40),
    borderRadius: moderateScale(20),
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F8FF',
  },
  content: {
    height: '100%',
    width: '100%',
    backgroundColor: '#F8F8FF',
  },
  map: {
    flex: 1,
  },
  headerContainer: {
    position: 'absolute',
    top: verticalScale(40),
    width: '100%',
    zIndex: 1,
    paddingVertical: verticalScale(10),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerContent: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: horizontalScale(20),
  },
  headerTitleContainer: {
    position: 'absolute',
    width: '100%',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: scaleFont(15),
    fontFamily: 'Righteous-Regular',
    alignSelf: 'center',
    letterSpacing: 1.5,
    color: '#000000',
  },
  headerSection: {
    gap: horizontalScale(10),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationNumberContainer: {
    position: 'absolute',
    alignSelf: 'flex-end',
    height: verticalScale(14),
    width: horizontalScale(14),
    backgroundColor: '#FF0000',
    borderRadius: moderateScale(14),
    zIndex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationNumber: {
    fontSize: moderateScale(11),
    fontFamily: 'SpaceGrotesk-Regular',
    color: '#FFFFFF',
  },
});

/**
 * Helper function to shuffle the feed when a post pin is clicked.
 * Clicked post is moved to the front of the feed.
 * @param {PopulatedPost[]} feed - The feed to shuffle.
 * @param {PopulatedPost} clickedPost - The post that was clicked.
 * @param {function} setFeed - The function to set the feed.
 * @returns {void}
 */
function shuffleFeed(
  feed: PopulatedPost[],
  clickedPost: PopulatedPost,
  setFeed: (feed: PopulatedPost[]) => void,
): void {
  // make a copy of the feed
  const newFeed = [...feed];

  // get index of clicked post
  const postIndex = newFeed.findIndex((p) => p._id === clickedPost._id);

  // remove the item at the index and return it
  const postToMove = newFeed.splice(postIndex, 1)[0];

  // add the removed element to the beginning of the array
  newFeed.unshift(postToMove);

  // set the feed to the new feed
  setFeed(newFeed);
}

/**
 * MapPin component for the map.
 */
function MapPin({ post, onClick }: { post: PopulatedPost; onClick: () => void }): JSX.Element {
  return (
    <MapboxGL.MarkerView coordinate={post.location.coordinates} allowOverlap>
      <TouchableOpacity style={styles.mapPin} onPress={onClick}>
        <Image
          source={{
            uri: `https://cdn.zeebra.app/profile-pictures/${post.owner.profilePicture}-50`,
          }}
          style={styles.mapPinImage}
        />
      </TouchableOpacity>
    </MapboxGL.MarkerView>
  );
}

type MapProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Map'>;

/**
 * Map screen component.
 */
export default function Map(props: MapProps): JSX.Element {
  // navigation params and navigation object
  const {
    route: { params },
    navigation,
  } = props;

  // redux queries
  const [updateUser] = useUpdateUserMutation();
  const {
    data: feed,
    isError: searchPostsIsError,
    error: searchPostsError,
    refetch: searchPostsRefetch,
  } = useSearchPostsQuery('');

  // get JWT and user location from redux store
  const userLocation: LocationState = useAppSelector((state) => state.location) as LocationState;
  const dispatch = useAppDispatch();

  // control onboarding modal visibility
  const [showOnboarding, setShowOnboarding] = React.useState(false);

  // store feed, user when selected, and map pins in state
  const [user, setUser] = React.useState<User | null>(null);
  const [pins, setPins] = React.useState<JSX.Element[]>([]);
  const [posts, setPosts] = React.useState<PopulatedPost[]>([]);

  // map camera ref and flat list ref to control movement
  const mapCameraRef = React.useRef<MapboxGL.Camera>(null);
  const postsListRef = React.useRef<FlatList<PopulatedPost>>(null);

  // initialize map, update OneSignal ID, and check if user has opened app before
  React.useEffect(() => {
    MapboxGL.setTelemetryEnabled(false);

    OneSignal.getDeviceState()
      .then((deviceState) => {
        if (deviceState?.userId) {
          updateUser({ onesignalId: deviceState.userId })
            .unwrap()
            .catch((err: unknown) => {
              Alert.alert('Oops, our bad...', JSON.stringify(err));
            });
        }
      })
      .catch((err: unknown) => {
        Alert.alert('Oops, our bad...', JSON.stringify(err));
      });

    // check if user has opened app before
    AsyncStorage.getItem('hasOpenedAppBefore')
      .then((hasOpenedAppBefore: string | null) => {
        // if user has not opened app before, show onboarding
        if (!hasOpenedAppBefore) {
          setShowOnboarding(true);
        }
      })
      .catch((err: unknown) => {
        Alert.alert('Oops, our bad...', JSON.stringify(err));
      });

    // FIX: remove
    // navigation.setParams({ eventType: 'invite', eventId: '6450253721761e2e0f43c9d3' });
  }, []);

  // hook to manage result from searchUsers query
  React.useEffect(() => {
    if (searchPostsIsError) {
      Alert.alert('Oops, our bad...', JSON.stringify(searchPostsError));
    } else if (feed) {
      setPosts(feed);
    }
  }, [feed, searchPostsIsError, searchPostsError]);

  // hook to detect if data has been sent to the screen from the navigation params
  React.useEffect(() => {
    if (params) {
      RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
    }
  }, [params]);

  // if a user is in the navigation params, set the posts to the user's posts
  // else, set the posts to be the feed generated by the backend
  React.useEffect(() => {
    if (user) {
      setPosts(params.postsFromSearch || []);
    } else if (feed) {
      setPosts(feed);
    }
  }, [user]);

  // when posts change, update pins
  React.useEffect(() => {
    setPins(
      posts.map((post: PopulatedPost, index: number) => (
        <MapPin
          key={post._id}
          post={post}
          onClick={
            user
              ? () => postsListRef.current?.scrollToIndex({ index, animated: false })
              : () => shuffleFeed(feed!, post, setPosts)
          }
        />
      )),
    );
  }, [posts]);

  return (
    <View style={styles.container}>
      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        visible={showOnboarding}
        onRequestClose={() =>
          AsyncStorage.setItem('hasOpenedAppBefore', 'true')
            .catch((err: unknown) => Alert.alert('Oops, our bad...', JSON.stringify(err)))
            .finally(() => setShowOnboarding(false))
        }
      >
        <OnboardingModal />
      </Modal>
      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>ZEEBRA</Text>
          </View>
          <View style={styles.headerContent}>
            <View style={styles.headerSection}>
              {(params?.user || (params?.eventType && params?.eventId)) && (
                <TouchableOpacity
                  onPress={() => {
                    if (user) {
                      setUser(null);
                    } else if (params?.eventType && params?.eventId) {
                      navigation.setParams({ eventType: undefined, eventId: undefined });
                    }
                  }}
                >
                  <Back size={scaleFont(28)} color="#AAAABB" />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => navigation.navigate('Notifications')}>
                <View style={styles.notificationNumberContainer}>
                  <Text style={styles.notificationNumber}>4</Text>
                </View>
                <Notification color="#2E2C2F" size={scaleFont(24)} />
              </TouchableOpacity>
              {feed?.length === 0 && (
                <TouchableOpacity
                  onPress={() => {
                    // generate feed
                    searchPostsRefetch();
                  }}
                >
                  <Ionicons name="refresh" size={scaleFont(28)} color="#2E2C2F" />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.headerSection}>
              <TouchableOpacity onPress={() => navigation.navigate('AddFriends')}>
                <AddFriends color="#2E2C2F" size={scaleFont(24)} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => navigation.navigate('Search')}>
                <Search size={scaleFont(24)} color="#2E2C2F" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <MapboxGL.MapView
          zoomEnabled
          scaleBarEnabled={false}
          logoEnabled={false}
          pitchEnabled={false}
          styleURL="mapbox://styles/mapbox/light-v11"
          style={styles.map}
          onDidFinishLoadingMap={() =>
            mapCameraRef.current?.setCamera({
              centerCoordinate: [userLocation.longitude, userLocation.latitude],
              zoomLevel: 12,
              animationMode: 'easeTo',
            })
          }
        >
          <MapboxGL.UserLocation
            onUpdate={(newLocation: MapboxGL.Location) => {
              dispatch(
                setUserLocation({
                  longitude: newLocation.coords.longitude,
                  latitude: newLocation.coords.latitude,
                }),
              );
            }}
          />
          <MapboxGL.Camera followUserLocation={false} ref={mapCameraRef} />
          {pins}
        </MapboxGL.MapView>
        {feed && feed.length > 0 && !user && !params?.eventType && !params?.eventId && (
          <View style={styles.footer}>
            <PostsModal
              populatedPosts={feed}
              setFocusedPost={mapCameraRef.current?.setCamera}
              onSwipeDown={() => setPosts([])}
              onRefresh={searchPostsRefetch}
            />
          </View>
        )}
        {params?.eventType && params?.eventId && (
          <View style={styles.footer}>
            <Event
              eventType={params.eventType}
              eventId={params.eventId}
              onSwipeDown={() => navigation.setParams({ eventType: undefined, eventId: undefined })}
              setLocation={mapCameraRef.current?.setCamera}
            />
          </View>
        )}
        {user && (
          <View style={styles.footer}>
            <Profile
              key={params.user?._id}
              flatlistRef={postsListRef}
              user={params.user as User}
              posts={params.postsFromSearch || []}
              onSwipeDown={() => setUser(null)}
              setFocusedPost={mapCameraRef.current?.setCamera}
              onRefresh={() => {
                searchPosts(`user=${params.user?._id}`)
                  .then((response: ApiResponse) => {
                    setPosts(response.data);
                  })
                  .catch((error: unknown) => {
                    // TODO: handle logging
                    console.log(error);
                  });
              }}
            />
          </View>
        )}
      </View>
    </View>
  );
}
