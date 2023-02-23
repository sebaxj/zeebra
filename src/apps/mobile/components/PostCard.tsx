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
  postList: {
    marginTop: verticalScale(30),
    width: '100%',
  },
  postHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginHorizontal: horizontalScale(20),
    marginVertical: verticalScale(10),
  },
  profilePicture: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: moderateScale(40),
    marginRight: horizontalScale(10),
  },
  postTitle: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  postFooter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(10),
    marginHorizontal: horizontalScale(10),
    marginTop: verticalScale(4),
  },
});

interface PostCardProps {
  populatedPosts: PopulatedPost[];
  setFocusedPost: (post: Post) => void;
  onSwipeDown: () => void;
}

function PostCard(props: PostCardProps): JSX.Element {
  const { populatedPosts, setFocusedPost, onSwipeDown } = props;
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
  const renderPost = React.useCallback((item: PopulatedPost): JSX.Element => {
    return (
      <View style={{ marginBottom: verticalScale(10) }}>
        <View style={styles.postHeader}>
          <Image
            source={{
              uri: `https://cdn.zeebra.app/profile-pictures/${item.owner.profilePicture}-50`,
            }}
            style={styles.profilePicture}
          />
          <View style={styles.postTitle}>
            <TouchableOpacity onPress={() => console.log('go to user page')}>
              <Text>{item.owner.username}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => console.log('go to location')}>
              <Text>{item.properties.name}</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Post item={item} height={POST_HEIGHT} width={POST_HEIGHT} />
        <View style={styles.postFooter}>
          {item.caption ? <Text style={{ fontWeight: 'bold' }}>{item.owner.username}</Text> : null}
          {item.caption ? <Text>{item.caption}</Text> : null}
        </View>
      </View>
    );
  }, []);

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
          style={styles.postList}
          data={populatedPosts}
          renderItem={({ item }) => renderPost(item)}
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

export default React.memo(PostCard);
