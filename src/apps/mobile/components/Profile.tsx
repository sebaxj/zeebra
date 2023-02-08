import React from 'react';
import { FlatList, Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getFollowers, getFollowing, searchPosts } from '../api/zeebra.api';

const POST_HEIGHT = 100;

const styles = StyleSheet.create({
  container: {
    display: 'flex',
    flex: 1,
    height: 200,
    backgroundColor: '#ffffff',
    borderTopRightRadius: 20,
    borderTopLeftRadius: 20,
    shadowColor: '#000000',
    shadowRadius: 5,
    shadowOpacity: 0.25,
  },
  header: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    margin: 15,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  profilePicture: {
    width: 60,
    height: 60,
    borderRadius: 25,
    marginRight: 15,
  },
  profileInfo: {},
  usernameText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  nameText: {
    fontSize: 16,
    color: '#808080',
  },
  followButton: {
    backgroundColor: '#1e90ff',
    width: 100,
    borderRadius: 6,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 5,
  },
  followButtonText: {
    color: '#ffffff',
  },
  followInfo: {
    marginLeft: 10,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  followComponent: {
    alignItems: 'center',
    margin: 5,
  },
  followComponentText: {
    fontSize: 14,
    color: '#808080',
  },
  postSection: {
    marginHorizontal: 15,
    height: 110,
  },
});

// type ProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'SearchProfile'>;
interface ProfileProps {
  user: User;
  onCancel: () => void;
}

function Profile(props: ProfileProps): JSX.Element {
  const { user, onCancel } = props;
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [followers, setFollowers] = React.useState<User[]>([]);
  const [following, setFollowing] = React.useState<User[]>([]);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);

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
    getFollowers()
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
    getFollowing()
      .then((res: { data: PopulatedFollowingUserRelationship[]; error: any; meta: any }) => {
        const followerUsers: User[] = res.data.map(
          (relationship: PopulatedFollowingUserRelationship) => relationship.secondaryUserId,
        );
        setFollowing(followerUsers);
      })
      .catch((err: unknown) => {
        console.log(err);
      });
  }, [user]);

  const renderPost = React.useCallback((item: Post): JSX.Element => {
    return (
      <Image
        source={{ uri: `https://cdn.zeebra.app/posts/${item.mediaKey}-250` }}
        style={{ width: POST_HEIGHT, height: POST_HEIGHT }}
      />
    );
  }, []);

  return (
    /*
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.text}>{data.username}</Text>
        <Text style={styles.text}>{`${data.firstName} ${data.lastName}`}</Text>
        <MaterialIcons name="menu" size={30} onPress={() => navigation.navigate('Settings')} />
      </View>
      <View style={styles.profileInfo}>
        <Text style={styles.text}>Profile Information</Text>
      </View>
      <View style={styles.postSection}>
        <FlatList
          data={[{ _id: '12345', data: 'test' }]}
          renderItem={({ item }) => <Text>{item.data}</Text>}
          keyExtractor={(item) => item._id}
        />
      </View>
    </SafeAreaView>
      */
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Image
          source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
          style={styles.profilePicture}
        />
        <View style={styles.headerContent}>
          <View style={styles.profileInfo}>
            <Text style={styles.usernameText}>{user.username}</Text>
            <Text style={styles.nameText}>{`${user.firstName} ${user.lastName}`}</Text>
            <TouchableOpacity style={styles.followButton} onPress={() => console.log('toggle follow')}>
              <Text style={styles.followButtonText}>Follow</Text>
            </TouchableOpacity>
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
      <FlatList
        style={styles.postSection}
        data={posts}
        renderItem={({ item }) => renderPost(item)}
        keyExtractor={(item) => item._id}
        horizontal={false}
        numColumns={3}
        getItemLayout={(data, index) => {
          return { length: POST_HEIGHT, offset: POST_HEIGHT * index, index };
        }}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          searchPosts(`user=${user._id}`)
            .then((res: { data: Post[]; error: any; meta: any }) => {
              setPosts(res.data);
            })
            .catch((err: unknown) => {
              console.log(err);
            })
            .finally(() => {
              setRefreshing(false);
            });
        }}
      />
    </SafeAreaView>
  );
}

export default Profile;
