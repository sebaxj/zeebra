import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AxiosError } from 'axios';
import React from 'react';
import { StyleSheet, Text, View, SafeAreaView, FlatList, Image, Alert } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {
  followUser,
  getAllUsers,
  getFollowing,
  getUser,
  searchPosts,
  unfollowUser,
} from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import CustomHeader from './CustomHeader';
import { Add } from './icons';
import { useAppSelector } from '../redux/hooks';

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
});

const RenderUser = React.memo(
  ({ user, onPress }: { user: User; onPress: (id: string) => void }) => {
    const [following, setFollowing] = React.useState<boolean>(false);
    const [pending, setPending] = React.useState<boolean>(false);
    const [backgroundColor, setBackgroundColor] = React.useState<string>('#B6465F');

    React.useEffect(() => {
      if (pending) {
        setBackgroundColor('#AAAABB');
      } else if (following) {
        setBackgroundColor('#7A7A7A');
      } else {
        setBackgroundColor('#B6465F');
      }
    }, [following, pending]);

    return (
      <View style={styles.userContainer}>
        <TouchableOpacity
          style={{ gap: verticalScale(1), alignItems: 'center', width: '100%' }}
          onPress={() => onPress(user._id)}
        >
          <View style={{ flexDirection: 'row' }}>
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: scaleFont(17),
                fontFamily: 'SpaceGrotesk-Bold',
              }}
            >
              {user.firstName}
            </Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: scaleFont(13),
                fontFamily: 'SpaceGrotesk-Light',
              }}
            >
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
              unfollowUser(user.username as string)
                .then(() => {
                  setFollowing(false);
                  setPending(false);
                })
                .catch((err: unknown) => {
                  // TODO: enable logging
                  console.log(err);
                });
            } else {
              followUser(user.username)
                .then(() => {
                  if (user.private) {
                    setPending(true);
                  } else {
                    setFollowing(true);
                  }
                })
                .catch((err: unknown) => {
                  // TODO: enable logging
                  console.log(err);
                });
            }
          }}
        >
          {pending ? (
            <MaterialIcons
              style={{ marginRight: horizontalScale(5) }}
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
  },
);

function Header(): JSX.Element {
  return (
    <View style={{ marginLeft: horizontalScale(17) }}>
      <Text
        style={{
          fontSize: scaleFont(15),
          fontFamily: 'SpaceGrotesk-Medium',
          letterSpacing: 1.5,
          color: '#909090',
        }}
      >
        SUGGESTED
      </Text>
    </View>
  );
}

type AddFriendsProps = NativeStackScreenProps<NavigationTypes.MapStackParamList, 'AddFriends'>;

export default function AddFriends(props: AddFriendsProps): JSX.Element {
  const { navigation } = props;
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;
  const [usersToFollow, setUsersToFollow] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);

  const onUsernameClick = React.useCallback(
    (id: string) => {
      setLoading(true);
      Promise.all([getUser(id), searchPosts(`user=${id}`)])
        .then((values) => {
          setLoading(false);
          navigation.navigate('Map', { user: values[0].data, postsFromSearch: values[1].data });
        })
        .catch((error: AxiosError) => {
          // TODO: handle error
          console.log(error);
          setLoading(false);
        });
    },
    [navigation],
  );

  React.useEffect(() => {
    setLoading(true);
    getAllUsers()
      .then((users: ApiResponse) => {
        getFollowing(jwt.id)
          .then((following: ApiResponse) => {
            setUsersToFollow(
              users.data.filter(
                (user: User) =>
                  !following.data.some(
                    (followingUser: PopulatedFollowingUserRelationship) =>
                      user._id === followingUser.secondaryUserId._id,
                  ),
              ),
            );
          })
          .catch((err: AxiosError) => {
            console.log(err);
          });
      })
      .catch((err: AxiosError) => {
        Alert.alert('Oops, our bad!', err.message, [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) return <Loading />;

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader
        title="FRIENDS"
        onBack={() => navigation.goBack()}
        marginTop={verticalScale(24)}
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
            getAllUsers()
              .then((users: ApiResponse) => {
                getFollowing(jwt.id)
                  .then((following: ApiResponse) => {
                    setUsersToFollow(
                      users.data.filter(
                        (user: User) =>
                          !following.data.some(
                            (followingUser: PopulatedFollowingUserRelationship) =>
                              user._id === followingUser.secondaryUserId._id,
                          ),
                      ),
                    );
                  })
                  .catch((err: AxiosError) => {
                    console.log(err);
                  });
              })
              .catch((err: AxiosError) => {
                Alert.alert('Oops, our bad!', err.message, [
                  { text: 'OK', onPress: () => navigation.goBack() },
                ]);
              })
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
