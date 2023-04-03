import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AxiosError } from 'axios';
import React from 'react';
import { StyleSheet, Text, View, SafeAreaView, FlatList, Image, Alert } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import Entypo from 'react-native-vector-icons/Entypo';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  followUser,
  getAllUsers,
  getFollowing,
  getUser,
  searchPosts,
  unfollowUser,
} from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  header: {
    paddingVertical: verticalScale(24),
    paddingHorizontal: horizontalScale(17),
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  backButton: {
    width: horizontalScale(24),
    height: horizontalScale(24),
    borderRadius: horizontalScale(12),
    backgroundColor: '#AAAABB',
  },
  headerSection: {
    flex: 1,
    justifyContent: 'center',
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
          style={{ gap: verticalScale(1), alignItems: 'center' }}
          onPress={() => onPress(user._id)}
        >
          <Text style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}>
            {user.firstName}
          </Text>
          <Text style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}>
            @{user.username}
          </Text>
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
          {!following && !pending ? (
            <Ionicons name="add-circle" size={horizontalScale(13)} color="#FFFFFF" />
          ) : null}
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
  const { decodeJWT } = useAuth();
  const [usersToFollow, setUsersToFollow] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);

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
        getFollowing(decodeJWT().id)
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
      <View style={styles.header}>
        <View style={styles.headerSection}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Entypo name="chevron-left" size={scaleFont(24)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <View style={styles.headerSection}>
          <Text
            style={{
              fontSize: scaleFont(15),
              fontFamily: 'Righteous-Regular',
              alignSelf: 'center',
              letterSpacing: 1.5,
            }}
          >
            FRIENDS
          </Text>
        </View>
        <View style={styles.headerSection} />
      </View>
      <View style={styles.content}>
        <FlatList
          data={usersToFollow}
          ListHeaderComponent={Header}
          numColumns={3}
          keyExtractor={(item: User) => item._id}
          renderItem={({ item }) => <RenderUser user={item} onPress={onUsernameClick} />}
        />
      </View>
    </SafeAreaView>
  );
}
