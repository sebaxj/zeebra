import React from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import { getFollowers, getFollowing, searchPosts } from '../api/zeebra.api';
import { useAuth } from '../auth/AuthProvider';
import { scaleFont, moderateScale, verticalScale, horizontalScale } from '../util/Metrics';

const POST_HEIGHT = horizontalScale(110);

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
    marginVertical: verticalScale(15),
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
  profileInfo: {},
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
    maxWidth: horizontalScale(120),
    borderRadius: moderateScale(6),
    paddingHorizontal: horizontalScale(5),
    paddingVertical: verticalScale(5),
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
  postSection: {
    marginTop: verticalScale(10),
    marginHorizontal: horizontalScale(15),
    alignSelf: 'center',
  },
});

// type ProfileProps = NativeStackScreenProps<NavigationTypes.ProfileStackParamList, 'SearchProfile'>;
interface ProfileProps {
  user: User;
}

function Profile(props: ProfileProps): JSX.Element {
  const { user } = props;
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [followers, setFollowers] = React.useState<User[]>([]);
  const [following, setFollowing] = React.useState<User[]>([]);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const [cardHeight, setCardHeight] = React.useState(new Animated.Value(verticalScale(250)));
  const [fullHeight, setFullHeight] = React.useState<boolean>(false);
  const { decodeJWT } = useAuth();
  const navigation = useNavigation();

  ////
  const [activated, setActivated] = React.useState(false);
  const [upperAnimation, setUpperAnimation] = React.useState(new Animated.Value(0));
  const [lowerAnimation, setLowerAnimation] = React.useState(new Animated.Value(0));
  const animatedStyles = {
    lower: {
      transform: [
        {
          translateY: lowerAnimation,
        },
      ],
    },
    upper: {
      transform: [
        {
          translateY: upperAnimation,
        },
      ],
    },
  };
  //////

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
    getFollowers(user._id)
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
    getFollowing(user._id)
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
        style={{
          width: POST_HEIGHT,
          height: POST_HEIGHT,
          marginHorizontal: horizontalScale(1),
          marginBottom: verticalScale(2),
        }}
      />
    );
  }, []);

  const renderFollowButton = (): JSX.Element => {
    const { id } = decodeJWT();
    return id === user._id ? (
      <TouchableOpacity
        style={{ ...styles.followButton, backgroundColor: '#EC555E' }}
        onPress={() => console.log('go to settings page')}
      >
        <Text style={styles.followButtonText}>Update Profile</Text>
      </TouchableOpacity>
    ) : (
      <TouchableOpacity style={styles.followButton} onPress={() => console.log('toggle follow')}>
        <Text style={styles.followButtonText}>Follow</Text>
      </TouchableOpacity>
    );
  };

  const flingUp = Gesture.Fling()
    .direction(Directions.UP)
    .onStart(() => {
      setActivated(!activated);
      // Animated.timing(upperAnimation, {
      //   toValue: activated ? 0 : 250,
      //   duration: 300,
      //   useNativeDriver: true,
      // }).start();
      Animated.timing(lowerAnimation, {
        toValue: activated ? 0 : -250,
        duration: 300,
        useNativeDriver: true,
      }).start();
      //   Animated.spring(cardHeight, {
      //     toValue: new Animated.Value(Dimensions.get('window').height),
      //     useNativeDriver: false,
      //   }).start(() => setFullHeight(true));
    });
  const flingDown = Gesture.Fling()
    .direction(Directions.DOWN)
    .onStart(() => {
      Animated.spring(cardHeight, {
        toValue: fullHeight ? new Animated.Value(250) : new Animated.Value(20),
        useNativeDriver: false,
      }).start(() => (fullHeight ? setFullHeight(false) : navigation.navigate('Map')));
    });
  const composedGestures = Gesture.Race(flingUp, flingDown);

  return (
    <GestureDetector gesture={composedGestures}>
      <SafeAreaView
        style={{ ...styles.container, maxHeight: fullHeight ? verticalScale(700) : 'auto' }}
      >
        <Animated.View style={[{ height: fullHeight ? cardHeight : 'auto' }, animatedStyles.lower]}>
          <View style={styles.header}>
            <Image
              source={{ uri: `https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250` }}
              style={styles.profilePicture}
            />
            <View style={styles.headerContent}>
              <View style={styles.profileInfo}>
                <Text style={styles.usernameText}>{user.username}</Text>
                <Text style={styles.nameText}>{`${user.firstName} ${user.lastName}`}</Text>
                {renderFollowButton()}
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
        </Animated.View>
      </SafeAreaView>
    </GestureDetector>
  );
}

export default Profile;
