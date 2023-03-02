import { AxiosError } from 'axios';
import React from 'react';
import {
  FlatList,
  Text,
  SafeAreaView,
  TouchableOpacity,
  StyleSheet,
  Image,
  View,
} from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { getFollowing } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  userContainer: {
    alignItems: 'center',
    gap: horizontalScale(2),
    marginVertical: horizontalScale(8),
    marginHorizontal: horizontalScale(12),
  },
  listContainer: {
    marginHorizontal: horizontalScale(10),
  },
  userAvatar: {
    width: horizontalScale(86),
    height: horizontalScale(86),
    borderRadius: horizontalScale(43),
  },
  inviteButton: {
    backgroundColor: '#EC555E',
    shadowColor: '#000000',
    shadowOpacity: 0.8,
    shadowRadius: 2,
    shadowOffset: {
      height: 1,
      width: 1,
    },
    paddingVertical: verticalScale(12),
    paddingHorizontal: horizontalScale(10),
    flexDirection: 'row',
    gap: horizontalScale(6),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: moderateScale(6),
  },
  inviteButtonContainer: {
    postion: 'absolute',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginHorizontal: horizontalScale(16),
    marginVertical: horizontalScale(16),
  },
});

const RenderUser = React.memo(
  ({ user, onClick, onRemove }: { user: User; onClick: () => void; onRemove: () => void }) => {
    const [selected, setSelected] = React.useState(false);

    return (
      <TouchableOpacity
        onPress={() => {
          if (selected) {
            onRemove();
          } else {
            onClick();
          }
          setSelected(!selected);
        }}
        style={styles.userContainer}
      >
        <Text style={{ fontSize: scaleFont(18), fontWeight: 'bold' }}>{user.firstName}</Text>
        <Text style={{ fontSize: scaleFont(16), color: '#565656' }}>{user.username}</Text>
        <Image
          source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
          style={{
            ...styles.userAvatar,
            borderWidth: selected ? moderateScale(4) : 0,
            borderColor: '#EC555E',
          }}
        />
      </TouchableOpacity>
    );
  },
);

function Invite(): JSX.Element {
  const [following, setFollowing] = React.useState<User[]>([]);
  const [selectedUserIds, setSelectedUserIds] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const { decodeJWT } = useAuth();

  // fetch following users
  React.useEffect(() => {
    setLoading(true);
    getFollowing(decodeJWT().id)
      .then((response: ApiResponse) => {
        setFollowing(
          response.data.map((user: PopulatedFollowingUserRelationship) => user.secondaryUserId),
        );
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <Loading />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text>Invite</Text>
      <FlatList
        style={styles.listContainer}
        data={following}
        numColumns={3}
        renderItem={({ item }) => (
          <RenderUser
            user={item}
            onClick={() => setSelectedUserIds([...selectedUserIds, item._id])}
            onRemove={() => setSelectedUserIds(selectedUserIds.filter((id) => id !== item._id))}
          />
        )}
      />
      <View style={styles.inviteButtonContainer}>
        <TouchableOpacity style={styles.inviteButton}>
          <Text style={{ fontSize: scaleFont(20), fontWeight: 'bold', color: '#FFFFFF' }}>
            Send Invites
          </Text>
          <FontAwesome name="send" size={scaleFont(18)} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default Invite;
