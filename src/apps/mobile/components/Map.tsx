import React from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Avatar } from 'react-native-ios-kit';
import Config from 'react-native-config';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import OneSignal from 'react-native-onesignal';
import { AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import Profile from './Profile';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import PostCard from './PostCard';
import Loading from './Loading';
import { useLocation } from './LocationProvider';
import UserListItem from './UserListItem';
import { AddFriends, Back, Notification, Search } from './icons';
import Event from './Event';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { useGetAllUsersQuery, useGetFollowingQuery } from '../redux/features/apiSlice';
import { searchPosts } from '../api/zeebra.api';
import { logout } from '../redux/features/authenticationSlice';

MapboxGL.setAccessToken(Config.MAPBOX_SECRET_KEY as string);

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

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
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
  },
  buttonContainer: {
    width: scaleFont(54),
    height: scaleFont(54),
    borderRadius: scaleFont(27),
    backgroundColor: '#B6465F',
    shadowColor: '#B6465F',
    shadowOpacity: 0.4,
    shadowRadius: 2,
    shadowOffset: {
      height: 2,
      width: 2,
    },
    alignItems: 'center',
    justifyContent: 'center',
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
  onboarding: {
    flex: 1,
    marginTop: verticalScale(32),
    marginHorizontal: horizontalScale(16),
  },
});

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

function keyExtractor(user: User): string {
  return user._id;
}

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

function OnboardingModal({ id }: { id: string }): JSX.Element {
  const [users, setUsers] = React.useState<(User & { isFollowing: boolean })[]>([]);
  const getAllUsersQueryResult = useGetAllUsersQuery();
  const getFollowingQueryResult = useGetFollowingQuery(
    { id, userIds: [] },
    { skip: !getAllUsersQueryResult.isSuccess },
  );

  // get users and check if they are currently followed
  React.useEffect(() => {
    if (!getFollowingQueryResult.isSuccess || !getAllUsersQueryResult.isSuccess) return;
    // for each user check if the current user is following them
    const usersToFollow: User[] = getAllUsersQueryResult.data.filter(
      (user: User) =>
        !getFollowingQueryResult.data.some(
          (followingUser: PopulatedFollowingUserRelationship) =>
            user._id === followingUser.secondaryUserId._id,
        ),
    );

    setUsers(usersToFollow.map((user: User) => ({ ...user, isFollowing: false })));
  }, [getFollowingQueryResult.isSuccess]);

  if (getAllUsersQueryResult.isLoading || getFollowingQueryResult.isLoading) return <Loading />;

  return (
    <View style={styles.onboarding}>
      <Text
        style={{
          fontSize: scaleFont(22),
          fontFamily: 'Righteous-Regular',
          textAlign: 'center',
          marginBottom: verticalScale(13),
          letterSpacing: 1.5,
        }}
      >
        Welcome to Zeebra!
      </Text>
      <Text
        style={{
          fontSize: scaleFont(15),
          fontFamily: 'SpaceGrotesk-Regular',
          textAlign: 'center',
          marginBottom: verticalScale(13),
        }}
      >
        It looks like this is the first time you&apos;ve opened our app. We recommend you add
        friends quickly below:
      </Text>
      <FlatList
        data={users}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => <UserListItem user={item} />}
      />
    </View>
  );
}

type MapProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Map'>;

export default function Map(props: MapProps): JSX.Element {
  const {
    route: { params },
    navigation,
  } = props;
  const { userLocation, setUserLocation } = useLocation();
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const [showOnboarding, setShowOnboarding] = React.useState(false);
  const [feed, setFeed] = React.useState<PopulatedPost[]>([]);
  const [user, setUser] = React.useState<User | null>(null);
  const [posts, setPosts] = React.useState<PopulatedPost[]>([]);
  const [pins, setPins] = React.useState<JSX.Element[]>([]);
  const camera = React.useRef<MapboxGL.Camera>(null);
  const flatlist = React.useRef<FlatList<PopulatedPost>>(null);

  // initialize map
  React.useEffect(() => {
    MapboxGL.setTelemetryEnabled(false);

    OneSignal.getDeviceState()
      .then((deviceState) => {
        if (deviceState?.userId) {
          updateUser(jwt.id, { onesignalId: deviceState.userId }).catch((err: AxiosError) => {
            // TODO: handel error
            console.log(err.message);
          });
        }
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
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
        // TODO: handle error
        console.log(err);
      });

    // generate feed
    searchPosts('')
      .then((response: ApiResponse) => {
        setFeed(response.data);
        setPosts(response.data);
      })
      .catch((err: unknown) => {
        console.log(err);
      });
    // FIX: remove
    // navigation.setParams({ eventType: 'invite', eventId: '6450253721761e2e0f43c9d3' });
  }, []);

  // set user and posts when Search returns results
  React.useEffect(() => {
    if (params?.user) {
      setUser(params.user);
    }
    if (params?.eventType && params?.eventId) {
      RNReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
    }
  }, [params]);

  // toggle map pins between feed and search results
  React.useEffect(() => {
    if (user) {
      setPosts(params.postsFromSearch || []);
    } else {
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
              ? () => flatlist.current?.scrollToIndex({ index, animated: false })
              : () => shuffleFeed(feed, post, setFeed)
          }
        />
      )),
    );
  }, [posts]);

  return (
    <View style={styles.page}>
      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        visible={showOnboarding}
        onRequestClose={() =>
          AsyncStorage.setItem('hasOpenedAppBefore', 'true')
            .catch((err: unknown) => console.log(err))
            .finally(() => setShowOnboarding(false))
        }
      >
        <OnboardingModal id={jwt.id} />
      </Modal>
      <View style={styles.container}>
        <View style={styles.headerContainer}>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>ZEEBRA</Text>
          </View>
          <View style={styles.headerContent}>
            <View style={styles.headerSection}>
              {(user || (params?.eventType && params?.eventId)) && (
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
              {feed.length === 0 && (
                <TouchableOpacity
                  onPress={() => {
                    // generate feed
                    searchPosts('')
                      .then((response: ApiResponse) => {
                        setFeed(response.data);
                        setPosts(response.data);
                      })
                      .catch((err: unknown) => {
                        console.log(err);
                      });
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
            camera.current?.setCamera({
              centerCoordinate: userLocation,
              zoomLevel: 12,
              animationMode: 'easeTo',
            })
          }
        >
          <MapboxGL.UserLocation
            onUpdate={(newLocation: MapboxGL.Location) => {
              setUserLocation([newLocation.coords.longitude, newLocation.coords.latitude]);
            }}
          />
          <MapboxGL.Camera followUserLocation={false} ref={camera} />
          {pins}
        </MapboxGL.MapView>
        {feed.length > 0 && !user && !params?.eventType && !params?.eventId && (
          <View style={styles.footer}>
            <PostCard
              populatedPosts={feed}
              setFocusedPost={camera.current?.setCamera}
              onSwipeDown={() => setFeed([])}
              onRefresh={() => {
                // generate feed
                searchPosts('')
                  .then((response: ApiResponse) => {
                    setFeed(response.data);
                    setPosts(response.data);
                  })
                  .catch((err: unknown) => {
                    console.log(err);
                  });
              }}
            />
          </View>
        )}
        {params?.eventType && params?.eventId && (
          <View style={styles.footer}>
            <Event
              eventType={params.eventType}
              eventId={params.eventId}
              onSwipeDown={() => navigation.setParams({ eventType: undefined, eventId: undefined })}
              setLocation={camera.current?.setCamera}
            />
          </View>
        )}
        {user && (
          <View style={styles.footer}>
            <Profile
              key={params.user?._id}
              flatlistRef={flatlist}
              user={params.user as User}
              posts={params.postsFromSearch || []}
              onSwipeDown={() => setUser(null)}
              setFocusedPost={camera.current?.setCamera}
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
