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
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import Entypo from 'react-native-vector-icons/Entypo';
import { getFollowers, getFollowing, searchPosts } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { scaleFont, moderateScale, verticalScale, horizontalScale } from '../util/Metrics';

const POST_HEIGHT = Dimensions.get('window').width;

const RenderPost = React.memo(({ item }: { item: Post }): JSX.Element => {
  return (
    <Image
      source={{ uri: `https://cdn.zeebra.app/posts/${item.mediaKey}-500` }}
      style={{
        width: POST_HEIGHT,
        height: POST_HEIGHT,
        marginBottom: verticalScale(2),
      }}
    />
  );
});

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
});

interface ProfileProps {
  user?: User;
  postViews?: Post[];
}

function Profile(props: ProfileProps): JSX.Element {
  const { user, postViews } = props;
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [followers, setFollowers] = React.useState<User[]>([]);
  const [following, setFollowing] = React.useState<User[]>([]);
  const [isFollowing, setIsFollowing] = React.useState<boolean>(false);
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

  React.useEffect(() => {
    // get posts for user with _id
    searchPosts(`user=${user?._id}`)
      .then((res: { data: Post[]; error: any; meta: any }) => {
        setPosts(res.data);
      })
      .catch((err: unknown) => {
        console.log(err);
      });

    // get number of followers for user with _id
    getFollowers(user?._id as string)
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
    getFollowing(user?._id as string)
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
    getFollowers(user?._id as string, [decodeJWT().id])
      .then((res: { data: PopulatedFollowerUserRelationship[]; error: any; meta: any }) => {
        if (res.data.length > 0) {
          setIsFollowing(true);
        }
      })
      .catch((err: unknown) => {
        console.log(err);
      });
  }, [user, decodeJWT]);

  const renderFollowButton = React.useMemo((): JSX.Element => {
    const { id } = decodeJWT();
    return id === user?._id ? (
      <TouchableOpacity
        style={{ ...styles.followButton, backgroundColor: '#EC555E' }}
        onPress={() => console.log('go to settings page')}
      >
        <Text style={styles.followButtonText}>Update Profile</Text>
      </TouchableOpacity>
    ) : (
      <TouchableOpacity
        style={
          isFollowing ? { ...styles.followButton, backgroundColor: '#EC555E' } : styles.followButton
        }
        onPress={() => console.log('toggle follow')}
      >
        {isFollowing ? (
          <Entypo style={{ marginRight: horizontalScale(5) }} name="check" color="#ffffff" />
        ) : (
          <View />
        )}
        <Text style={styles.followButtonText}>{isFollowing ? 'Following' : 'Follow'}</Text>
      </TouchableOpacity>
    );
  }, [isFollowing, user, decodeJWT]);

  const renderHeader = React.useMemo((): JSX.Element => {
    return (
      <View style={styles.header}>
        <Image
          source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user?.profilePicture}-250` }}
          style={styles.profilePicture}
        />
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.usernameText}>{user?.username}</Text>
            <Text style={styles.nameText}>{`${user?.firstName} ${user?.lastName}`}</Text>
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
    return <Text style={styles.noPostsText}>No posts yet</Text>;
  }, []);

  const keyExtractor = React.useCallback((item: Post): string => item._id, []);

  const renderContent = React.useMemo((): JSX.Element => {
    return (
      <FlatList
        style={styles.profileContent}
        data={posts}
        renderItem={({ item }) => <RenderPost item={item} />}
        keyExtractor={keyExtractor}
        getItemLayout={(data, index) => {
          return { length: POST_HEIGHT, offset: POST_HEIGHT * index, index };
        }}
        refreshing={refreshing}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={listEmptyComponent}
        onRefresh={() => {
          setRefreshing(true);
          Promise.all([
            searchPosts(`user=${user?._id}`),
            getFollowers(user?._id as string),
            getFollowing(user?._id as string),
            getFollowers(user?._id as string, [decodeJWT().id]),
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
        useNativeDriver: false,
      }).start(() => setFullHeight(true));
    });
  const flingDown = Gesture.Fling()
    .direction(Directions.DOWN)
    .onStart(() => {
      if (fullHeight) {
        Animated.spring(cardHeight, {
          toValue: verticalScale(280),
          useNativeDriver: false,
        }).start(() => setFullHeight(false));
      } else {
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

Profile.defaultProps = {
  user: {
    _id: '',
    profilePicture: 'default',
    username: '',
    firstName: '',
    lastName: '',
    private: false,
    verified: false,
  },
  postViews: [],
};

export default Profile;
