import React from 'react';
import { Animated, Dimensions, FlatList, StyleSheet } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scaleFont, moderateScale, verticalScale, horizontalScale } from '../util/Metrics';
import Post from './Post';

const POST_HEIGHT = Dimensions.get('window').width;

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

interface PostCardProps {
  populatedPosts: PopulatedPost[];
  setFocusedPost: (post: Post) => void;
  onSwipeDown: () => void;
}

function PostCard(props: PostCardProps): JSX.Element {
  const { populatedPosts, setFocusedPost, onSwipeDown } = props;
  const [posts, setPosts] = React.useState<PopulatedPost[]>(populatedPosts);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const [fullHeight, setFullHeight] = React.useState<boolean>(false);
  const [cardHeight, setCardHeight] = React.useState<Animated.Value>(
    new Animated.Value(verticalScale(280)),
  );
  const [cardTransistion, setCardTransistion] = React.useState<Animated.Value>(
    new Animated.Value(0),
  );

  // track the current post being viewed
  const onViewableItemsChanged = React.useRef(({ viewableItems }: { viewableItems: any }) => {
    const currentPost = viewableItems[0];
    if (currentPost !== undefined) setFocusedPost(currentPost.item);
  });

  const keyExtractor = React.useCallback((item: PopulatedPost): string => item._id, []);

  const flingUp = Gesture.Fling()
    .direction(Directions.UP)
    .onStart(() => {
      Animated.spring(cardHeight, {
        toValue: verticalScale(680),
        speed: 10,
        useNativeDriver: false,
      }).start(() => setFullHeight(true));
    });
  const flingDown = Gesture.Fling()
    .direction(Directions.DOWN)
    .onStart(() => {
      if (cardHeight > new Animated.Value(verticalScale(280)) || fullHeight) {
        Animated.spring(cardHeight, {
          toValue: verticalScale(280),
          useNativeDriver: false,
        }).start(() => setFullHeight(false));
      } else {
        Animated.spring(cardTransistion, {
          toValue: verticalScale(320),
          useNativeDriver: false,
        }).start(() => onSwipeDown());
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
        <FlatList
          style={styles.profileContent}
          data={posts}
          renderItem={({ item }) => <Post item={item} height={POST_HEIGHT} width={POST_HEIGHT} />}
          keyExtractor={keyExtractor}
          getItemLayout={(data, index) => {
            return {
              length: POST_HEIGHT,
              offset: POST_HEIGHT * index,
              index,
            };
          }}
          refreshing={refreshing}
          onViewableItemsChanged={onViewableItemsChanged.current}
          viewabilityConfig={{
            itemVisiblePercentThreshold: 60,
          }}
          onRefresh={() => {
            setRefreshing(true);
            setRefreshing(false);
          }}
        />
      </Animated.View>
    </GestureDetector>
  );
}

export default PostCard;
