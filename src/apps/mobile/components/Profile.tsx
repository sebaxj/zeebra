import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View, Modal as RNModal } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Avatar } from 'react-native-ios-kit';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { AxiosError } from 'axios';
import {
  followUser,
  getFollowers,
  getFollowing,
  getUser,
  searchPosts,
  unfollowUser,
} from '../api/zeebra.api';
import { scaleFont, moderateScale, verticalScale, horizontalScale } from '../util/Metrics';
import Post from './Post';
import Modal from './Modal';
import UserListItem from './UserListItem';
import CustomHeader from './CustomHeader';
import { Add } from './icons';
import { useAppSelector } from '../redux/hooks';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    marginTop: verticalScale(32),
    marginHorizontal: horizontalScale(16),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    marginVertical: verticalScale(15.5),
    gap: horizontalScale(12),
    paddingRight: horizontalScale(8),
    alignItems: 'center',
    flex: 1,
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
  posts: PopulatedPost[];
  setFocusedPost?: (config: MapboxGL.CameraStop | MapboxGL.CameraStops) => void;
  disableCloseButton?: boolean;
  onSwipeDown?: () => void;
  flatlistRef?: React.RefObject<FlatList<PopulatedPost>>;
  onRefresh: () => void;
}

function Profile(props: ProfileProps): JSX.Element {
  const { setFocusedPost, disableCloseButton, onSwipeDown, flatlistRef, onRefresh } = props;
  const [user, setUser] = React.useState<User>(props.user);
  const [posts, setPosts] = React.useState<PopulatedPost[]>(props.posts);
  const [followers, setFollowers] = React.useState<(User & { isFollowing: boolean })[]>([]);
  const [following, setFollowing] = React.useState<(User & { isFollowing: boolean })[]>([]);
  const [isFollowing, setIsFollowing] = React.useState<boolean>(false);
  const [isPending, setIsPending] = React.useState<boolean>(false);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const [showFollowers, setShowFollowers] = React.useState<boolean>(false);
  const [showFollowing, setShowFollowing] = React.useState<boolean>(false);
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const navigation = useNavigation();

  // track the current post being viewed
  const onViewableItemsChanged = React.useRef(({ changed }: { changed: any }) => {
    if (changed.length > 0 && setFocusedPost) {
      setFocusedPost({
        centerCoordinate: [
          (changed[0].item as Post).location.coordinates[0],
          (changed[0].item as Post).location.coordinates[1] - 0.02,
        ],
        zoomLevel: 12,
        animationMode: 'easeTo',
      });
    }
  });

  const onUsernameClick = React.useCallback(
    (id: string) => {
      Promise.all([getUser(id), searchPosts(`user=${id}`)])
        .then((values) => {
          if (showFollowers) setShowFollowers(false);
          if (showFollowing) setShowFollowing(false);
          navigation.navigate('Map', { user: values[0].data, postsFromSearch: values[1].data });
        })
        .catch((error: AxiosError) => {
          // TODO: handle error
          console.log(error);
        });
    },
    [showFollowers, showFollowing],
  );

  React.useEffect(() => {
    // get posts for user with _id
    Promise.all([
      searchPosts(`user=${user._id}`),
      getFollowers(user._id as string),
      getFollowing(user._id as string),
      getUser(user._id as string),
      getFollowing(jwt.id),
    ])
      .then(([postsRes, followersRes, followingRes, userRes, followingUsersRes]: ApiResponse[]) => {
        // set user and posts
        setPosts(postsRes.data);
        setUser(userRes.data);

        // set followers and check if current user is following
        if (
          followersRes.data.some(
            (relationship: PopulatedFollowerUserRelationship) =>
              relationship.primaryUserId._id === jwt.id,
          )
        ) {
          setIsFollowing(true);
        } else {
          setIsFollowing(false);
        }

        // set followers
        setFollowers(
          followersRes.data.map((relationship: PopulatedFollowerUserRelationship) => ({
            ...relationship.primaryUserId,
            isFollowing: followingUsersRes.data.some(
              (userRelationship: PopulatedFollowingUserRelationship) =>
                userRelationship.secondaryUserId._id === relationship.primaryUserId._id,
            ),
          })),
        );

        // set following
        setFollowing(
          followingRes.data.map((relationship: PopulatedFollowingUserRelationship) => ({
            ...relationship.secondaryUserId,
            isFollowing: followingUsersRes.data.some(
              (userRelationship: PopulatedFollowingUserRelationship) =>
                userRelationship.secondaryUserId._id === relationship.secondaryUserId._id,
            ),
          })),
        );
      })
      .catch((error: AxiosError) => {
        console.log(err);
      });
  }, []);

  React.useEffect(() => {
    // get number of followers for user with _id
    Promise.all([getFollowers(user._id as string), getFollowing(jwt.id)])
      .then(([followersRes, followingUsersRes]: ApiResponse[]) => {
        // set followers
        setFollowers(
          followersRes.data.map((relationship: PopulatedFollowerUserRelationship) => ({
            ...relationship.primaryUserId,
            isFollowing: followingUsersRes.data.some(
              (userRelationship: PopulatedFollowingUserRelationship) =>
                userRelationship.secondaryUserId._id === relationship.primaryUserId._id,
            ),
          })),
        );
      })
      .catch((err: unknown) => {
        console.log(err);
      });
  }, [isFollowing]);

  // update the user's posts when the posts refresh in the parent component
  React.useEffect(() => {
    setPosts(props.posts);
    flatlistRef?.current?.scrollToOffset({ offset: 0, animated: false });
  }, [props.posts]);

  const renderFollowButton = React.useMemo((): JSX.Element => {
    const { id } = jwt;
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
        <Add size={horizontalScale(16)} color="#FFFFFF" />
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
          <View style={{ flex: 1 }}>
            <View>
              <Text
                numberOfLines={1}
                style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}
              >
                {user.firstName}
              </Text>
            </View>
            <View>
              <Text
                numberOfLines={1}
                style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}
              >
                @{user.username}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.headerRightTop}>
            <TouchableOpacity onPress={() => setShowFollowers(true)}>
              <View style={styles.headerRightTopItem}>
                <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Medium' }}>
                  {followers.length}
                </Text>
                <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
                  Followers
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowFollowing(true)}>
              <View style={styles.headerRightTopItem}>
                <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Medium' }}>
                  {following.length}
                </Text>
                <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
                  Following
                </Text>
              </View>
            </TouchableOpacity>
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

  const keyExtractor = React.useCallback((item: PopulatedPost): string => item._id, []);
  const userKeyExtractor = React.useCallback(
    (item: User & { isFollowing: boolean }): string => item._id,
    [],
  );

  const renderContent = React.useMemo((): JSX.Element => {
    return (
      <FlatList
        ref={flatlistRef}
        style={styles.content}
        data={posts}
        renderItem={({ item }) => <Post post={item} user={user} onClick={onUsernameClick} />}
        keyExtractor={keyExtractor}
        refreshing={refreshing}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={listEmptyComponent}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 50,
        }}
        onRefresh={() => {
          setRefreshing(true);
          Promise.all([
            onRefresh(),
            getFollowers(user._id as string),
            getFollowing(user._id as string),
            getUser(user._id as string),
            getFollowing(jwt.id),
          ])
            .then(
              ([refreshResponse, followersRes, followingRes, userRes, followingUsersRes]: [
                void,
                ApiResponse,
                ApiResponse,
                ApiResponse,
                ApiResponse,
              ]) => {
                // set user and posts
                setUser(userRes.data);

                // set followers and check if current user is following
                if (
                  followersRes.data.some(
                    (relationship: PopulatedFollowerUserRelationship) =>
                      relationship.primaryUserId._id === jwt.id,
                  )
                ) {
                  setIsFollowing(true);
                } else {
                  setIsFollowing(false);
                }

                // set followers
                setFollowers(
                  followersRes.data.map((relationship: PopulatedFollowerUserRelationship) => ({
                    ...relationship.primaryUserId,
                    isFollowing: followingUsersRes.data.some(
                      (userRelationship: PopulatedFollowingUserRelationship) =>
                        userRelationship.secondaryUserId._id === relationship.primaryUserId._id,
                    ),
                  })),
                );

                // set following
                setFollowing(
                  followingRes.data.map((relationship: PopulatedFollowingUserRelationship) => ({
                    ...relationship.secondaryUserId,
                    isFollowing: followingUsersRes.data.some(
                      (userRelationship: PopulatedFollowingUserRelationship) =>
                        userRelationship.secondaryUserId._id === relationship.secondaryUserId._id,
                    ),
                  })),
                );
                RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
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
  }, [posts, refreshing, renderHeader, listEmptyComponent, keyExtractor]);

  return (
    <Modal disableCloseButton={disableCloseButton} onClose={onSwipeDown}>
      <RNModal
        animationType="slide"
        presentationStyle="pageSheet"
        visible={showFollowers}
        onRequestClose={() => setShowFollowers(false)}
      >
        <View style={styles.content}>
          <CustomHeader title="FOLLOWERS" />
          <FlatList
            data={followers}
            keyExtractor={userKeyExtractor}
            renderItem={({ item }) => <UserListItem user={item} onClick={onUsernameClick} />}
          />
        </View>
      </RNModal>
      <RNModal
        animationType="slide"
        presentationStyle="pageSheet"
        visible={showFollowing}
        onRequestClose={() => setShowFollowing(false)}
      >
        <View style={styles.content}>
          <CustomHeader title="FOLLOWING" />
          <FlatList
            data={following}
            keyExtractor={userKeyExtractor}
            renderItem={({ item }) => <UserListItem user={item} onClick={onUsernameClick} />}
          />
        </View>
      </RNModal>
      {renderContent}
    </Modal>
  );
}

Profile.defaultProps = {
  disableCloseButton: false,
  setFocusedPost: undefined,
  onSwipeDown: undefined,
  flatlistRef: undefined,
};

export default React.memo(Profile);
