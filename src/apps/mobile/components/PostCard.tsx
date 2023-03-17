import { AxiosError } from 'axios';
import React from 'react';
import { Animated, Dimensions, FlatList, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getUser, searchPosts } from '../api/zeebra.api';
import { moderateScale, verticalScale, horizontalScale } from '../util/Metrics';
import Modal from './Modal';
import Post from './Post';

const POST_HEIGHT = Dimensions.get('window').width;

const styles = StyleSheet.create({
  container: {
    marginTop: verticalScale(25),
    marginHorizontal: horizontalScale(16),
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
  const [feed, setFeed] = React.useState<PopulatedPost[]>(populatedPosts);
  const navigation = useNavigation();

  const onUsernameClick = React.useCallback((id: string) => {
    Promise.all([getUser(id), searchPosts(`user=${id}`)])
      .then((values) => {
        navigation.navigate('Map', { data: values[0].data, postsFromSearch: values[1].data });
      })
      .catch((error: AxiosError) => {
        // TODO: handle error
        console.log(error);
      });
  }, []);

  // track the current post being viewed
  const onViewableItemsChanged = React.useRef(({ viewableItems }: { viewableItems: any }) => {
    const currentPost = viewableItems[0];
    if (currentPost !== undefined) setFocusedPost(currentPost.item);
  });

  const keyExtractor = React.useCallback((item: PopulatedPost): string => item._id, []);

  return (
    <Modal onClose={onSwipeDown}>
      <FlatList
        style={styles.container}
        data={feed}
        renderItem={({ item }) => (
          <Post post={item as unknown as Post} user={item.owner} onClick={onUsernameClick} />
        )}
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
          itemVisiblePercentThreshold: 80,
        }}
        onRefresh={() => {
          setRefreshing(true);
          searchPosts('')
            .then((response: ApiResponse) => {
              setFeed(response.data);
            })
            .catch((err: AxiosError) => {
              // TODO: handle error
              console.log(err);
            })
            .finally(() => {
              setRefreshing(false);
            });
        }}
      />
    </Modal>
  );
}

export default React.memo(PostCard);
