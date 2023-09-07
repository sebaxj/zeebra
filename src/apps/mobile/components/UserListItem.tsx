import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { followUser, unfollowUser } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import { Add } from './icons';
import { useAppSelector } from '../redux/hooks';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: verticalScale(8),
  },
  userAvatar: {
    width: horizontalScale(56),
    height: horizontalScale(56),
    borderRadius: horizontalScale(28),
  },
  contentLeft: {
    flexDirection: 'row',
    gap: horizontalScale(12),
    alignItems: 'center',
    marginRight: horizontalScale(8),
    flex: 1,
  },
  followButton: {
    width: horizontalScale(134),
    height: verticalScale(31),
    borderRadius: moderateScale(8),
    gap: horizontalScale(8),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followButtonText: {
    color: '#ffffff',
    fontFamily: 'SpaceGrotesk-Bold',
    fontSize: scaleFont(13),
  },
});

function UserListItem({
  user,
  onClick,
}: {
  user: User & { isFollowing: boolean };
  onClick?: (id: string) => void;
}): JSX.Element {
  const [isFollowing, setIsFollowing] = React.useState(user.isFollowing);
  const [isPending, setIsPending] = React.useState(false);
  const [backgroundColor, setBackgroundColor] = React.useState('#B6465F');
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;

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
    <View style={styles.container}>
      {onClick ? (
        <TouchableOpacity onPress={() => onClick(user._id)} style={{ flex: 1 }}>
          <View style={styles.contentLeft}>
            <Image
              source={{
                uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250`,
              }}
              style={styles.userAvatar}
            />
            <View style={{ flex: 1 }}>
              <View>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}
                >
                  {user.firstName} {user.lastName}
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
        </TouchableOpacity>
      ) : (
        <View style={styles.contentLeft}>
          <Image
            source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
            style={styles.userAvatar}
          />
          <View style={{ flex: 1 }}>
            <View>
              <Text
                numberOfLines={1}
                style={{ fontSize: scaleFont(17), fontFamily: 'SpaceGrotesk-Bold' }}
              >
                {user.firstName} {user.lastName}
              </Text>
              <Text
                numberOfLines={1}
                style={{ fontSize: scaleFont(13), fontFamily: 'SpaceGrotesk-Light' }}
              >
                @{user.username}
              </Text>
            </View>
          </View>
        </View>
      )}
      {jwt.id !== user._id && (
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
          {isPending ? <Text style={styles.followButtonText}>Pending</Text> : null}
          {!isFollowing && !isPending ? <Add size={horizontalScale(16)} color="#FFFFFF" /> : null}
          {isFollowing ? (
            <Text style={styles.followButtonText}>Following</Text>
          ) : (
            <Text style={styles.followButtonText}>Add</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

export default React.memo(UserListItem);
