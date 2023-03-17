import React, { Component } from 'react';
import { FlatList, Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Avatar } from 'react-native-ios-kit';
import Config from 'react-native-config';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import OneSignal from 'react-native-onesignal';
import { AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Entypo from 'react-native-vector-icons/Entypo';
import Profile from './Profile';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import {
  followUser,
  getAllUsers,
  getFollowing,
  searchPosts,
  unfollowUser,
  updateUser,
} from '../api/zeebra.api';
import PostCard from './PostCard';
import { AuthContext } from '../auth/AuthProvider';
import Loading from './Loading';

MapboxGL.setAccessToken(Config.MAPBOX_SECRET_KEY as string);

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  container: {
    height: '100%',
    width: '100%',
    backgroundColor: '#FFFFFF',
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
  searchIcon: {
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 1,
    shadowOffset: {
      height: 1,
      width: 1,
    },
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
  },
  buttonContainer: {
    width: verticalScale(36),
    height: verticalScale(36),
    borderRadius: verticalScale(18),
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
  activityAndInviteGroup: {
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
    fontSize: moderateScale(12),
    color: '#FFFFFF',
  },
  onboarding: {
    paddingTop: verticalScale(30),
    paddingHorizontal: horizontalScale(20),
  },
  userAvatar: {
    width: horizontalScale(56),
    height: horizontalScale(56),
    borderRadius: horizontalScale(28),
  },
  userContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: verticalScale(8),
  },
  userItemText: {
    gap: horizontalScale(2),
  },
  userItemContent: {
    flexDirection: 'row',
    gap: horizontalScale(12),
    alignItems: 'center',
  },
  followButton: {
    width: horizontalScale(120),
    borderRadius: moderateScale(6),
    paddingHorizontal: horizontalScale(5),
    paddingVertical: verticalScale(5),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: verticalScale(5),
  },
  followButtonText: {
    color: '#ffffff',
    fontFamily: 'SpaceGrotesk-Regular',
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

function keyExtractor(user: User): string {
  return user._id;
}

const RenderUser = React.memo(
  ({ user }: { user: User & { isFollowing: boolean } }): JSX.Element => {
    const [isFollowing, setIsFollowing] = React.useState(user.isFollowing);
    const [isPending, setIsPending] = React.useState(false);
    const [backgroundColor, setBackgroundColor] = React.useState('#B6465F');

    React.useEffect(() => {
      if (isPending) {
        setBackgroundColor('#AAAABB');
      } else if (isFollowing) {
        setBackgroundColor('#7A7A7A');
      } else {
        setBackgroundColor('#B6465F');
      }
    }, [isFollowing, isPending]);

    return (
      <View style={styles.userContainer}>
        <View style={styles.userItemContent}>
          <Image
            source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
            style={styles.userAvatar}
          />
          <View style={styles.userItemText}>
            <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}>
              {user.firstName} {user.lastName}
            </Text>
            <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
              @{user.username}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={{ ...styles.followButton, backgroundColor }}
          onPress={() => {
            if (isFollowing || isPending) {
              unfollowUser(user?.username as string)
                .then(() => {
                  setIsFollowing(false);
                  setIsPending(false);
                })
                .catch((err: unknown) => {
                  // TODO: enable logging
                  console.log(err);
                });
            } else {
              followUser(user.username as string)
                .then(() => {
                  if (user.private) {
                    setIsPending(true);
                  } else {
                    setIsFollowing(true);
                  }
                })
                .catch((err: unknown) => {
                  // TODO: enable logging
                  console.log(err);
                });
            }
          }}
        >
          {isPending ? (
            <MaterialIcons
              style={{ marginRight: horizontalScale(5) }}
              name="pending"
              color="#ffffff"
            />
          ) : null}
          {isFollowing ? (
            <Entypo style={{ marginRight: horizontalScale(5) }} name="check" color="#ffffff" />
          ) : null}
          {isPending ? <Text style={styles.followButtonText}>Pending</Text> : null}
          {isFollowing ? (
            <Text style={styles.followButtonText}>Following</Text>
          ) : (
            <Text style={styles.followButtonText}>Follow</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  },
);

type MapProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'Map'>;

export default class Map extends Component<
  MapProps,
  {
    latitude: number | null;
    longitude: number | null;
    feedGenerated: boolean;
    feed: PopulatedPost[];
    feedPins: JSX.Element[];
    focusedPost?: Post | PopulatedPost;
    showPostCard: boolean;
    showSearchResults: boolean;
    showOnboarding: boolean;
    suggestedUsers?: (User & { isFollowing: boolean })[];
    loading: boolean;
  }
> {
  // eslint-disable-next-line react/static-property-placement
  static contextType = AuthContext;

  constructor(props: MapProps) {
    super(props);
    this.state = {
      latitude: null,
      longitude: null,
      feedGenerated: false,
      showPostCard: false,
      feed: [],
      feedPins: [],
      showSearchResults: false,
      showOnboarding: false,
      loading: false,
    };
  }

  componentDidMount() {
    MapboxGL.setTelemetryEnabled(false);

    // update player id
    const { decodeJWT } = this.context as React.ContextType<typeof AuthContext>;

    OneSignal.getDeviceState()
      .then((deviceState) => {
        if (deviceState?.userId) {
          updateUser(decodeJWT().id, { onesignalId: deviceState.userId }).catch(
            (err: AxiosError) => {
              // TODO: handel error
              console.log(err.message);
            },
          );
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
          this.setState({ loading: true });

          // get users and check if they are currently followed
          getAllUsers()
            .then((response: ApiResponse) => {
              getFollowing(
                decodeJWT().id,
                response.data.map((user: User) => user._id),
              )
                .then((res: ApiResponse) => {
                  // for each user check if the current user is following them
                  response.data.forEach((user: User) => {
                    // eslint-disable-next-line no-param-reassign
                    (user as User & { isFollowing: boolean }).isFollowing = res.data.some(
                      (userRelationship: PopulatedFollowingUserRelationship) =>
                        user._id === userRelationship.secondaryUserId._id,
                    );
                  });
                  this.setState({ showOnboarding: true, suggestedUsers: response.data });
                })
                .catch((err: AxiosError) => {
                  // TODO: handle error
                  console.log(err.message);
                });
            })
            .catch((err: AxiosError) => {
              // TODO: handle error
              console.log(err.message);
            })
            .finally(() => {
              this.setState({ loading: false });
            });
        }
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
      });
  }

  componentDidUpdate() {
    const { latitude, longitude, feedGenerated } = this.state;
    const {
      route: { params },
      navigation,
    } = this.props;

    if (params?.coordinates && params?.postsFromSearch) {
      this.setState({
        feed: params.postsFromSearch,
        feedPins: params.postsFromSearch.map((post: PopulatedPost) => (
          <MapPin
            key={post._id}
            post={post}
            onClick={() => {
              const { feed } = this.state;

              // get index of clicked post
              const postIndex = feed.findIndex((p) => p._id === post._id);

              // remove the item at the index and return it
              const postToMove = feed.splice(postIndex, 1)[0];

              // add the removed element to the beginning of the array
              feed.unshift(postToMove);

              this.setState({ showPostCard: true });
            }}
          />
        )),
        feedGenerated: true,
        showSearchResults: true,
        longitude: params.coordinates[0],
        latitude: params.coordinates[1],
      });
      navigation.setParams({ coordinates: undefined, postsFromSearch: undefined });
    } else if (params?.postsFromSearch) {
      this.setState({
        feed: params.postsFromSearch,
        feedPins: params.postsFromSearch.map((post: PopulatedPost) => (
          <MapPin key={post._id} post={post} onClick={() => {}} />
        )),
        feedGenerated: true,
        showSearchResults: true,
      });
      this.setFocusedPost(params.postsFromSearch[0]);
      navigation.setParams({ postsFromSearch: undefined });
    } else if (!feedGenerated && latitude && longitude) {
      // generate feed
      searchPosts('')
        .then((response: ApiResponse) => {
          this.setState({
            feed: response.data,
            feedPins: response.data.map((post: PopulatedPost) => (
              <MapPin
                key={post._id}
                post={post}
                onClick={() => {
                  const { feed } = this.state;

                  // get index of clicked post
                  const postIndex = feed.findIndex((p) => p._id === post._id);

                  // remove the item at the index and return it
                  const postToMove = feed.splice(postIndex, 1)[0];

                  // add the removed element to the beginning of the array
                  feed.unshift(postToMove);

                  this.setState({ showPostCard: true });
                }}
              />
            )),
            feedGenerated: true,
            showPostCard: true,
          });
          this.setFocusedPost(response.data[0]);
        })
        .catch((err: unknown) => {
          console.log(err);
        });
    }
  }

  /**
   * Function to set focusedPost state
   * @param {Post} post
   */
  setFocusedPost = (post?: Post | PopulatedPost) => {
    if (post) {
      this.setState({
        focusedPost: post,
        latitude: post.location.coordinates[1],
        longitude: post.location.coordinates[0],
      });
    }
  };

  render() {
    // destructuring state assignment
    const {
      latitude,
      longitude,
      feed,
      showPostCard,
      feedPins,
      showSearchResults,
      showOnboarding,
      loading,
      suggestedUsers,
    } = this.state;
    const {
      route: { params },
      navigation,
    } = this.props;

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

    const renderPosts = (): JSX.Element => {
      return showPostCard && feed.length > 0 ? (
        <View style={styles.footer}>
          <PostCard
            key={feed.map((post: PopulatedPost) => post._id).join('')}
            populatedPosts={feed}
            setFocusedPost={this.setFocusedPost}
            onSwipeDown={() => this.setState({ showPostCard: false })}
          />
        </View>
      ) : (
        <View />
      );
    };

    if (loading) return <Loading />;

    return (
      <View style={styles.page}>
        <Modal
          animationType="slide"
          presentationStyle="pageSheet"
          visible={showOnboarding}
          onRequestClose={() =>
            AsyncStorage.setItem('hasOpenedAppBefore', 'true')
              .catch((err: unknown) => console.log(err))
              .finally(() => this.setState({ showOnboarding: false }))
          }
        >
          <View style={styles.onboarding}>
            <Text
              style={{
                fontSize: scaleFont(22),
                fontFamily: 'SpaceGrotesk-Bold',
                textAlign: 'center',
                marginBottom: verticalScale(13),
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
              It looks like this is the first time you've opened our app. We recommend you add
              friends quickly below:
            </Text>
            <FlatList
              data={suggestedUsers}
              keyExtractor={keyExtractor}
              renderItem={({ item }) => <RenderUser user={item} />}
            />
          </View>
        </Modal>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.activityAndInviteGroup}>
              {/* <View>
                <View style={styles.notificationNumberContainer}>
                  <Text style={styles.notificationNumber}>4</Text>
                </View>
                <TouchableOpacity
                  style={styles.buttonContainer}
                  onPress={() => navigation.navigate('Activity')}
                >
                  <Ionicons name="ios-notifications" size={scaleFont(25)} color="white" />
                </TouchableOpacity>
              </View> */}
              {showSearchResults ? (
                <TouchableOpacity
                  style={styles.buttonContainer}
                  onPress={() => {
                    this.setState({
                      feedGenerated: false,
                      showSearchResults: false,
                    });
                    navigation.setParams({
                      coordinates: undefined,
                      postsFromSearch: undefined,
                      data: undefined,
                    });
                  }}
                >
                  <Ionicons name="ios-chevron-back" size={scaleFont(30)} color="white" />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={styles.buttonContainer}
                onPress={() => navigation.navigate('Invite')}
              >
                <FontAwesome name="send" size={scaleFont(20)} color="white" />
              </TouchableOpacity>
            </View>
            <View style={styles.searchIcon}>
              <FontAwesome
                name="search"
                size={scaleFont(30)}
                color="black"
                onPress={() => navigation.navigate('Search')}
              />
            </View>
          </View>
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
                this.setState({
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                });
              }}
            />
            <MapboxGL.Camera
              zoomLevel={8}
              animationMode="easeTo"
              followUserLocation={false}
              centerCoordinate={[longitude || -122.419418, latitude || 37.774929]}
            />
            {feedPins}
          </MapboxGL.MapView>
          {params?.data ? renderProfile() : renderPosts()}
        </View>
      </View>
    );
  }
}
