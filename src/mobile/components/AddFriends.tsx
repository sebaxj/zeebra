import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, Text, View, SafeAreaView, FlatList, Image, Alert } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import CustomHeader from './CustomHeader';
import { Add } from './icons';
import { useAppSelector } from '../redux/hooks';
import {
  useFollowUserMutation,
  useGetAllUsersQuery,
  useGetFollowingQuery,
  useGetUserQuery,
  useSearchPostsQuery,
  useUnfollowUserMutation,
} from '../redux/features/apiSlice';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  content: {
    flex: 1,
  },
  userContainer: {
    alignItems: 'center',
    gap: verticalScale(8),
    marginVertical: horizontalScale(12),
    marginHorizontal: horizontalScale(19),
  },
  userAvatar: {
    width: horizontalScale(86),
    height: horizontalScale(86),
    borderRadius: horizontalScale(43),
  },
  userContent: {
    gap: verticalScale(1),
    alignItems: 'center',
    width: '100%',
  },
  userHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: scaleFont(17),
    fontFamily: 'SpaceGrotesk-Bold',
  },
  userSubHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: scaleFont(13),
    fontFamily: 'SpaceGrotesk-Light',
  },
  userLineItem: {
    flexDirection: 'row',
  },
  followButton: {
    width: horizontalScale(72),
    height: verticalScale(28),
    borderRadius: moderateScale(4),
    gap: horizontalScale(8),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followButtonText: {
    color: '#ffffff',
    fontFamily: 'SpaceGrotesk-Bold',
    fontSize: scaleFont(11),
  },
  headerContainer: {
    marginLeft: horizontalScale(17),
  },
  headerText: {
    fontSize: scaleFont(15),
    fontFamily: 'SpaceGrotesk-Medium',
    letterSpacing: 1.5,
    color: '#909090',
  },
});

interface RenderUserProps {
  user: User;
  onPress: (user: User, posts: PopulatedPost[]) => void;
}

/**
 * Memoization equality function for the memeoized components
 * @param prevProps - previous props
 * @param nextProps - next props
 * @returns {boolean} - true if the props are equal, false otherwise
 */
function userIsEqual(prevProps: RenderUserProps, nextProps: RenderUserProps): boolean {
  return prevProps.user._id === nextProps.user._id;
}

/**
 * User component for rendering a user in the AddFriends screen
 */
const RenderUser = React.memo(({ user, onPress }: RenderUserProps) => {
  const [following, setFollowing] = React.useState<boolean>(false);
  const [pending, setPending] = React.useState<boolean>(false);
  const [backgroundColor, setBackgroundColor] = React.useState<string>('#B6465F');
  const [skip, setSkip] = React.useState<boolean>(true);
  const [unfollowUser] = useUnfollowUserMutation();
  const [followUser] = useFollowUserMutation();
  const getUserQueryResult = useGetUserQuery(user._id, { skip });
  const searchPostsQueryResult = useSearchPostsQuery(`user=${user._id}`, { skip });

  React.useEffect(() => {
    if (pending) {
      setBackgroundColor('#AAAABB');
    } else if (following) {
      setBackgroundColor('#7A7A7A');
    } else {
      setBackgroundColor('#B6465F');
    }
  }, [following, pending]);

  React.useEffect(() => {
    if (getUserQueryResult.isSuccess && searchPostsQueryResult.isSuccess) {
      onPress(getUserQueryResult.data, searchPostsQueryResult.data);
    }
  }, [
    getUserQueryResult.isSuccess,
    getUserQueryResult.data,
    searchPostsQueryResult.isSuccess,
    searchPostsQueryResult.data,
  ]);

  return (
    <View style={styles.userContainer}>
      <TouchableOpacity
        style={styles.userContent}
        onPress={() => {
          setSkip(false);
        }}
      >
        <View style={styles.userLineItem}>
          <Text numberOfLines={1} style={styles.userHeaderText}>
            {user.firstName}
          </Text>
        </View>
        <View style={styles.userLineItem}>
          <Text numberOfLines={1} style={styles.userSubHeaderText}>
            @{user.username}
          </Text>
        </View>
      </TouchableOpacity>
      <Image
        source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
        style={styles.userAvatar}
      />
      <TouchableOpacity
        style={{ ...styles.followButton, backgroundColor }}
        onPress={() => {
          if (following || pending) {
            unfollowUser(user.username)
              .unwrap()
              .then(() => {
                setFollowing(false);
                setPending(false);
              })
              .catch((err: unknown) => {
                Alert.alert('Oops, our bad!', JSON.stringify(err), [
                  {
                    text: 'OK',
                  },
                ]);
              });
          } else {
            followUser(user.username)
              .unwrap()
              .then(() => {
                if (user.private) {
                  setPending(true);
                } else {
                  setFollowing(true);
                }
              })
              .catch((err: unknown) => {
                Alert.alert('Oops, our bad!', JSON.stringify(err), [
                  {
                    text: 'OK',
                  },
                ]);
              });
          }
        }}
      >
        {pending ? (
          <MaterialIcons
            style={{ marginRight: horizontalScale(4) }}
            name="pending"
            color="#FFFFFF"
          />
        ) : null}
        {pending ? <Text style={styles.followButtonText}>PENDING</Text> : null}
        {!following && !pending ? <Add size={horizontalScale(13)} color="#FFFFFF" /> : null}
        {following ? (
          <Text style={styles.followButtonText}>FOLLOWING</Text>
        ) : (
          <Text style={styles.followButtonText}>ADD</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}, userIsEqual);

/**
 * Header for the users flat list
 */
function Header(): JSX.Element {
  return (
    <View style={styles.headerContainer}>
      <Text style={styles.headerText}>SUGGESTED</Text>
    </View>
  );
}

type AddFriendsProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'AddFriends'>;

/**
 * AddFriends screen component which renders a list of users to follow
 */
export default function AddFriends(props: AddFriendsProps): JSX.Element {
  const { navigation } = props;
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const [usersToFollow, setUsersToFollow] = React.useState<User[]>([]);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const getAllUsersQueryResult = useGetAllUsersQuery();
  const getFollowingQueryResult = useGetFollowingQuery(
    { id: jwt.id, userIds: [] },
    { skip: !getAllUsersQueryResult.isSuccess },
  );

  /**
   * Method to navigate to a user profile when a user item is pressed
   */
  const onUsernameClick = React.useCallback(
    (user: User, posts: PopulatedPost[]) => {
      navigation.navigate('Map', { user, posts });
    },
    [navigation],
  );

  React.useEffect(() => {
    if (!getFollowingQueryResult.isSuccess || !getAllUsersQueryResult.isSuccess) return;
    // for each user check if the current user is following them
    setUsersToFollow(
      getAllUsersQueryResult.data.filter(
        (user: User) =>
          !getFollowingQueryResult.data.some(
            (followingUser: PopulatedFollowingUserRelationship) =>
              user._id === followingUser.secondaryUserId._id,
          ),
      ),
    );
  }, [getFollowingQueryResult.isSuccess, getFollowingQueryResult.data]);

  React.useEffect(() => {
    if (getFollowingQueryResult.isError) {
      Alert.alert('Oops, our bad!', JSON.stringify(getFollowingQueryResult.error), [
        {
          text: 'OK',
          onPress: () => {
            navigation.goBack();
          },
        },
      ]);
    } else if (getAllUsersQueryResult.isError) {
      Alert.alert('Oops, our bad!', JSON.stringify(getAllUsersQueryResult.error), [
        {
          text: 'OK',
          onPress: () => {
            navigation.goBack();
          },
        },
      ]);
    }
  }, [
    getFollowingQueryResult.isError,
    getFollowingQueryResult.error,
    getAllUsersQueryResult.isError,
    getAllUsersQueryResult.error,
  ]);

  if (getAllUsersQueryResult.isLoading || getFollowingQueryResult.isLoading) return <Loading />;

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader
        title="FRIENDS"
        onBack={() => navigation.goBack()}
        marginTop={verticalScale(12)}
      />
      <View style={styles.content}>
        <FlatList
          data={usersToFollow}
          refreshing={refreshing}
          ListHeaderComponent={Header}
          numColumns={3}
          keyExtractor={(item: User) => item._id}
          renderItem={({ item }) => <RenderUser user={item} onPress={onUsernameClick} />}
          onRefresh={() => {
            setRefreshing(true);
            getFollowingQueryResult
              .refetch()
              .unwrap()
              .finally(() => {
                setRefreshing(false);
                RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
              });
          }}
        />
      </View>
    </SafeAreaView>
  );
}
