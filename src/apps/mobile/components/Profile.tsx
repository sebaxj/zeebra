import React from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Avatar } from 'react-native-ios-kit';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  followUser,
  getFollowers,
  getFollowing,
  getUser,
  searchPosts,
  unfollowUser,
} from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { scaleFont, moderateScale, verticalScale, horizontalScale } from '../util/Metrics';
import Post from './Post';
import Modal from './Modal';

const POST_HEIGHT = Dimensions.get('window').width * 0.95;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: horizontalScale(16),
  },
  headerLeft: {
    flexDirection: 'row',
    marginVertical: verticalScale(15.5),
    gap: horizontalScale(12),
    alignItems: 'center',
  },
  headerRight: {
    gap: verticalScale(16),
    alignItems: 'center',
  },
  headerRightTop: {
    flexDirection: 'row',
    gap: horizontalScale(16),
  },
  headerRightTopItem: {
    alignItems: 'center',
  },
  followButton: {
    width: horizontalScale(144),
    height: verticalScale(31),
    borderRadius: moderateScale(6),
    gap: horizontalScale(8),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followButtonText: {
    color: '#ffffff',
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Bold',
  },
  profileContent: {
    marginTop: verticalScale(24),
  },
  emptyComponentText: {
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Medium',
    color: '#7A7A7A',
    textAlign: 'center',
    marginVertical: verticalScale(20),
  },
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
  const [animatedCardHeight, setAnimatedCardHeight] = React.useState<Animated.Value>(
    new Animated.Value(Dimensions.get('window').height * 0.5),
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
  }, []);

  React.useEffect(() => {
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
  }, [isFollowing]);

  const renderFollowButton = React.useMemo((): JSX.Element => {
    const { id } = decodeJWT();
    if (user._id === id) {
      // if user is viewing their own profile
      return (
        <TouchableOpacity
          style={{ ...styles.followButton, backgroundColor: '#7A7A7A' }}
          onPress={() => navigation.navigate('Settings', { data: user })}
        >
          <Text style={styles.followButtonText}>Edit</Text>
        </TouchableOpacity>
      );
    }
    if (isFollowing) {
      // user is following
      return (
        <TouchableOpacity
          style={{ ...styles.followButton, backgroundColor: '#7A7A7A' }}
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
          <Text style={styles.followButtonText}>Following</Text>
        </TouchableOpacity>
      );
    }
    if (isPending) {
      // user requested to follow
      return (
        <TouchableOpacity
          style={{ ...styles.followButton, backgroundColor: '#AAAABB' }}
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
        style={{ ...styles.followButton, backgroundColor: '#B6465F' }}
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
        <Ionicons name="add-circle" size={horizontalScale(16)} color="#FFFFFF" />
        <Text style={styles.followButtonText}>Add</Text>
      </TouchableOpacity>
    );
  }, [isFollowing, isPending]);

  const renderHeader = React.useMemo((): JSX.Element => {
    return (
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Avatar
            size={horizontalScale(56)}
            url={`https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250`}
          />
          <View>
            <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}>
              {user.firstName}
            </Text>
            <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
              @{user.username}
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.headerRightTop}>
            <View style={styles.headerRightTopItem}>
              <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Medium' }}>
                {followers.length}
              </Text>
              <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
                Followers
              </Text>
            </View>
            <View style={styles.headerRightTopItem}>
              <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Medium' }}>
                {following.length}
              </Text>
              <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
                Following
              </Text>
            </View>
          </View>
          {renderFollowButton}
        </View>
      </View>
    );
  }, [user, followers, following]);

  const listEmptyComponent = React.useMemo((): JSX.Element => {
    return user.private && !isFollowing ? (
      <Text style={styles.emptyComponentText}>User is private</Text>
    ) : (
      <Text style={styles.emptyComponentText}>No posts yet</Text>
    );
  }, [isFollowing, user.private]);

  const keyExtractor = React.useCallback((item: Post): string => item._id, []);

  const renderContent = React.useMemo((): JSX.Element => {
    return (
      <FlatList
        style={styles.profileContent}
        data={posts}
        renderItem={({ item }) => (
          <Post
            item={item}
            height={POST_HEIGHT}
            width={POST_HEIGHT}
            profilePicture={user.profilePicture}
            username={user.username}
          />
        )}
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
          itemVisiblePercentThreshold: 80,
        }}
        onRefresh={() => {
          setRefreshing(true);
          Promise.all([
            searchPosts(`user=${user._id}`),
            getFollowers(user._id),
            getFollowing(user._id),
            getUser(user._id),
          ])
            .then(
              (
                res: [
                  { data: Post[]; error: any; meta: any },
                  { data: PopulatedFollowerUserRelationship[]; error: any; meta: any },
                  { data: PopulatedFollowingUserRelationship[]; error: any; meta: any },
                  { data: User; error: any; meta: any },
                ],
              ) => {
                setUser(res[3].data);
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
                if (
                  res[1].data.some(
                    (relationship: PopulatedFollowerUserRelationship) =>
                      relationship.primaryUserId._id === decodeJWT().id,
                  )
                ) {
                  setIsFollowing(true);
                } else {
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
  }, [posts, refreshing, user, renderHeader, listEmptyComponent, keyExtractor]);

  return (
    <Modal disableCloseButton={disableCloseButton} onClose={() => navigation.navigate('Map')}>
      {renderContent}
    </Modal>
  );
}

Profile.defaultProps = {
  disableCloseButton: false,
};

export default React.memo(Profile);
