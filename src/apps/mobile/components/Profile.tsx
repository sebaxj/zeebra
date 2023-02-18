import React from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Directions,
  Gesture,
  GestureDetector,
  State,
  TapGestureHandler,
  TapGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import Entypo from 'react-native-vector-icons/Entypo';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import {
  followUser,
  getFollowers,
  getFollowing,
  getLikedPosts,
  getSavedPosts,
  getUser,
  likePost,
  savePost,
  searchPosts,
  unfollowUser,
  unlikePost,
  unsavePost,
} from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { scaleFont, moderateScale, verticalScale, horizontalScale } from '../util/Metrics';

const POST_HEIGHT = Dimensions.get('window').width;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderTopRightRadius: moderateScale(20),
    borderTopLeftRadius: moderateScale(20),
    shadowColor: '#000000',
    shadowRadius: 5,
    shadowOpacity: 0.3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(15),
    marginHorizontal: horizontalScale(15),
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  profilePicture: {
    width: horizontalScale(60),
    height: verticalScale(60),
    borderRadius: moderateScale(25),
    marginRight: horizontalScale(15),
  },
  usernameText: {
    fontSize: scaleFont(20),
    fontWeight: 'bold',
  },
  nameText: {
    fontSize: scaleFont(16),
    color: '#808080',
  },
  followButton: {
    backgroundColor: '#1e90ff',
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
  },
  followInfo: {
    marginLeft: horizontalScale(10),
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  followComponent: {
    alignItems: 'center',
    marginHorizontal: horizontalScale(5),
    marginVertical: verticalScale(5),
  },
  followComponentText: {
    fontSize: scaleFont(14),
    color: '#808080',
  },
  profileContent: {
    marginTop: verticalScale(25),
    width: '100%',
  },
  noPostsText: {
    fontSize: scaleFont(16),
    color: '#808080',
    textAlign: 'center',
  },
  postActions: {
    flex: 1,
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
    paddingVertical: verticalScale(10),
    paddingHorizontal: horizontalScale(10),
    gap: horizontalScale(10),
    position: 'absolute',
    height: POST_HEIGHT,
  },
  postActionIcons: {
    alignItems: 'center',
  },
});

const RenderPost = React.memo(({ item }: { item: Post }): JSX.Element => {
  const [liked, setLiked] = React.useState<boolean>(false);
  const [saved, setSaved] = React.useState<boolean>(false);

  // like/unlike on double tap
  const doubleTapRef = React.createRef<TapGestureHandler>();
  const onDoubleTap = React.useCallback(
    (event: TapGestureHandlerStateChangeEvent) => {
      if (event.nativeEvent.state === State.ACTIVE) {
        if (liked) {
          unlikePost(item._id)
            .then(() => setLiked(false))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        } else {
          likePost(item._id)
            .then(() => setLiked(true))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        }
      }
    },
    [item._id, liked],
  );

  React.useEffect(() => {
    // check if post is liked
    getLikedPosts()
      .then((posts: ApiResponse) => {
        const foundPost: Post | undefined = posts.data.find((post: Post) => post._id === item._id);
        if (foundPost) setLiked(true);
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
      });

    // check if post is saved
    getSavedPosts()
      .then((posts: ApiResponse) => {
        const foundPost: Post | undefined = posts.data.find((post: Post) => post._id === item._id);
        if (foundPost) setSaved(true);
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
      });
  }, [liked, saved, item._id]);

  return (
    <View>
      <TapGestureHandler ref={doubleTapRef} numberOfTaps={2} onHandlerStateChange={onDoubleTap}>
        <Image
          source={{ uri: `https://cdn.zeebra.app/posts/${item.mediaKey}-500` }}
          style={{
            width: POST_HEIGHT,
            height: POST_HEIGHT,
            marginBottom: verticalScale(2),
          }}
        />
      </TapGestureHandler>
      <View style={styles.postActions}>
        <View>
          {liked ? (
            <FontAwesome
              name="heart"
              onPress={() => {
                unlikePost(item._id)
                  .then(() => setLiked(false))
                  .catch((err: unknown) => {
                    // TODO: Show error
                    console.log(err);
                  });
              }}
              size={scaleFont(30)}
              color="#EC555E"
            />
          ) : (
            <FontAwesome
              name="heart-o"
              onPress={() => {
                likePost(item._id)
                  .then(() => setLiked(true))
                  .catch((err: unknown) => {
                    // TODO: Show error
                    console.log(err);
                  });
              }}
              size={scaleFont(30)}
              color="white"
            />
          )}
        </View>
        <View style={styles.postActionIcons}>
          {saved ? (
            <FontAwesome
              name="bookmark"
              onPress={() => {
                unsavePost(item._id)
                  .then(() => setSaved(false))
                  .catch((err: unknown) => {
                    // TODO: Show error
                    console.log(err);
                  });
              }}
              size={scaleFont(30)}
              color="#EC555E"
            />
          ) : (
            <FontAwesome
              name="bookmark-o"
              onPress={() => {
                savePost(item._id)
                  .then(() => setSaved(true))
                  .catch((err: unknown) => {
                    // TODO: Show error
                    console.log(err);
                  });
              }}
              size={scaleFont(30)}
              color="white"
            />
          )}
        </View>
        {/*
        <FontAwesome
          name="share"
          onPress={() => console.log('share')}
          size={scaleFont(30)}
          color="white"
        />
        */}
      </View>
    </View>
  );
});

interface ProfileProps {
  user: User;
  setFocusedPost: (post: Post) => void;
  disableCloseButton?: boolean;
}

function Profile(props: ProfileProps): JSX.Element {
  const { setFocusedPost, disableCloseButton } = props;
  const [user, setUser] = React.useState<User>(props.user);
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [followers, setFollowers] = React.useState<User[]>([]);
  const [following, setFollowing] = React.useState<User[]>([]);
  const [isFollowing, setIsFollowing] = React.useState<boolean>(false);
  const [isPending, setIsPending] = React.useState<boolean>(false);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const [fullHeight, setFullHeight] = React.useState<boolean>(false);
  const [cardHeight, setCardHeight] = React.useState<Animated.Value>(
    new Animated.Value(verticalScale(280)),
  );
  const [cardTransistion, setCardTransistion] = React.useState<Animated.Value>(
    new Animated.Value(0),
  );
  const { decodeJWT } = useAuth();
  const navigation = useNavigation();

  // track the current post being viewed
  const onViewableItemsChanged = React.useRef(({ viewableItems }: { viewableItems: any }) => {
    const currentPost = viewableItems[0];
    if (currentPost !== undefined) setFocusedPost(currentPost.item);
  });

  React.useEffect(() => {
    // get posts for user with _id
    searchPosts(`user=${user._id}`)
      .then((res: { data: Post[]; error: any; meta: any }) => {
        setPosts(res.data);
      })
      .catch((err: unknown) => {
        console.log(err);
      });

    // get number of followers for user with _id
    getFollowers(user._id as string)
      .then((res: { data: PopulatedFollowerUserRelationship[]; error: any; meta: any }) => {
        const followerUsers: User[] = res.data.map(
          (relationship: PopulatedFollowerUserRelationship) => relationship.primaryUserId,
        );
        setFollowers(followerUsers);
      })
      .catch((err: unknown) => {
        console.log(err);
      });

    // get number of following for user with _id
    getFollowing(user._id as string)
      .then((res: { data: PopulatedFollowingUserRelationship[]; error: any; meta: any }) => {
        const followerUsers: User[] = res.data.map(
          (relationship: PopulatedFollowingUserRelationship) => relationship.secondaryUserId,
        );
        setFollowing(followerUsers);
      })
      .catch((err: unknown) => {
        console.log(err);
      });

    // check if user is following
    getFollowers(user._id as string, [decodeJWT().id])
      .then((res: { data: PopulatedFollowerUserRelationship[]; error: any; meta: any }) => {
        if (res.data.length > 0) {
          setIsFollowing(true);
        }
      })
      .catch((err: unknown) => {
        console.log(err);
      });

    // refresh user
    getUser(user._id as string)
      .then((response: ApiResponse) => {
        setUser(response.data);
      })
      .catch((err: unknown) => {
        console.log(err);
      });
  }, [decodeJWT]);

  const renderFollowButton = React.useMemo((): JSX.Element => {
    const { id } = decodeJWT();
    if (user._id === id) {
      // if user is viewing their own profile
      return (
        <TouchableOpacity
          style={{ ...styles.followButton, backgroundColor: '#EC555E' }}
          onPress={() => navigation.navigate('Settings', { data: user })}
        >
          <Text style={styles.followButtonText}>Update Profile</Text>
        </TouchableOpacity>
      );
    }
    if (isFollowing) {
      // user is following
      return (
        <TouchableOpacity
          style={{ ...styles.followButton, backgroundColor: '#EC555E' }}
          onPress={() => {
            unfollowUser(user?.username as string)
              .then(() => {
                setIsFollowing(false);
              })
              .catch((err: unknown) => {
                // TODO: enable logging
                console.log(err);
              });
          }}
        >
          <Entypo style={{ marginRight: horizontalScale(5) }} name="check" color="#ffffff" />
          <Text style={styles.followButtonText}>Following</Text>
        </TouchableOpacity>
      );
    }
    if (isPending) {
      // user requested to follow
      return (
        <TouchableOpacity
          style={{ ...styles.followButton, backgroundColor: '#808080' }}
          onPress={() => {
            unfollowUser(user?.username as string)
              .then(() => {
                setIsPending(false);
              })
              .catch((err: unknown) => {
                // TODO: enable logging
                console.log(err);
              });
          }}
        >
          <MaterialIcons
            style={{ marginRight: horizontalScale(5) }}
            name="pending"
            color="#ffffff"
          />
          <Text style={styles.followButtonText}>Pending</Text>
        </TouchableOpacity>
      );
    }

    // user is not following
    return (
      <TouchableOpacity
        style={styles.followButton}
        onPress={() => {
          followUser(user.username as string)
            .then(() => {
              if (user?.private) {
                setIsPending(true);
              } else {
                setIsFollowing(true);
              }
            })
            .catch((err: unknown) => {
              // TODO: enable logging
              console.log(err);
            });
        }}
      >
        <Text style={styles.followButtonText}>Follow</Text>
      </TouchableOpacity>
    );
  }, [decodeJWT, user, isFollowing, isPending]);

  const renderHeader = React.useMemo((): JSX.Element => {
    return (
      <View style={styles.header}>
        <Image
          source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
          style={styles.profilePicture}
        />
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.usernameText}>{user.username}</Text>
            <Text style={styles.nameText}>{`${user.firstName} ${user?.lastName}`}</Text>
            {renderFollowButton}
          </View>
          <View style={styles.followInfo}>
            <View style={styles.followComponent}>
              <Text style={styles.followComponentText}>Followers</Text>
              <Text style={styles.followComponentText}>{followers.length}</Text>
            </View>
            <View style={styles.followComponent}>
              <Text style={styles.followComponentText}>Following</Text>
              <Text style={styles.followComponentText}>{following.length}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  }, [user, followers, following, renderFollowButton]);

  const listEmptyComponent = React.useMemo((): JSX.Element => {
    return user.private && !isFollowing ? (
      <Text style={styles.noPostsText}>User is private</Text>
    ) : (
      <Text style={styles.noPostsText}>No posts yet</Text>
    );
  }, [isFollowing, user.private]);

  const keyExtractor = React.useCallback((item: Post): string => item._id, []);

  const renderContent = React.useMemo((): JSX.Element => {
    return (
      <FlatList
        style={styles.profileContent}
        data={posts}
        renderItem={({ item }) => <RenderPost item={item} />}
        keyExtractor={keyExtractor}
        getItemLayout={(data, index) => {
          return {
            length: POST_HEIGHT,
            offset: POST_HEIGHT * index,
            index,
          };
        }}
        refreshing={refreshing}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={listEmptyComponent}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 60,
        }}
        onRefresh={() => {
          setRefreshing(true);
          Promise.all([
            searchPosts(`user=${user._id}`),
            getFollowers(user._id as string),
            getFollowing(user._id as string),
            getFollowers(user._id as string, [decodeJWT().id]),
          ])
            .then(
              (
                res: [
                  { data: Post[]; error: any; meta: any },
                  { data: PopulatedFollowerUserRelationship[]; error: any; meta: any },
                  { data: PopulatedFollowingUserRelationship[]; error: any; meta: any },
                  { data: PopulatedFollowerUserRelationship[]; error: any; meta: any },
                ],
              ) => {
                setPosts(res[0].data);
                setFollowers(
                  res[1].data.map(
                    (relationship: PopulatedFollowerUserRelationship) => relationship.primaryUserId,
                  ),
                );
                setFollowing(
                  res[2].data.map(
                    (relationship: PopulatedFollowingUserRelationship) =>
                      relationship.secondaryUserId,
                  ),
                );
                if (res[3].data.length > 0) {
                  setIsFollowing(true);
                } else if (res[3].data.length === 0) {
                  setIsFollowing(false);
                }
              },
            )
            .catch((err: unknown) => {
              // TODO: enable logging
              console.log(err);
            })
            .finally(() => {
              setRefreshing(false);
            });
        }}
      />
    );
  }, [posts, refreshing, user, renderHeader, decodeJWT, listEmptyComponent, keyExtractor]);

  const flingUp = Gesture.Fling()
    .direction(Directions.UP)
    .onStart(() => {
      Animated.spring(cardHeight, {
        toValue: verticalScale(680),
        speed: 10,
        useNativeDriver: false,
      }).start(() => setFullHeight(true));
    });
  const flingDown = Gesture.Fling()
    .direction(Directions.DOWN)
    .onStart(() => {
      if (cardHeight > new Animated.Value(verticalScale(280)) || fullHeight) {
        Animated.spring(cardHeight, {
          toValue: verticalScale(280),
          useNativeDriver: false,
        }).start(() => setFullHeight(false));
      } else if (!disableCloseButton) {
        Animated.spring(cardTransistion, {
          toValue: verticalScale(320),
          useNativeDriver: false,
        }).start(() => navigation.navigate('Map'));
      }
    });
  const composedGestures = Gesture.Race(flingUp, flingDown);

  return (
    <GestureDetector gesture={composedGestures}>
      <Animated.View
        style={{
          ...styles.container,
          height: cardHeight,
          transform: [{ translateY: cardTransistion }],
        }}
      >
        {renderContent}
      </Animated.View>
    </GestureDetector>
  );
}

export default Profile;
