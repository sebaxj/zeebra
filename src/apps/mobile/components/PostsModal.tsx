import { AxiosError } from 'axios';
import React from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MapboxGL from '@rnmapbox/maps';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { getUser, searchPosts } from '../api/zeebra.api';
import { verticalScale, horizontalScale } from '../util/Metrics';
import Modal from './Modal';
import Post from './Post';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: verticalScale(24),
    marginHorizontal: horizontalScale(16),
  },
});

interface PostsModalProps {
  populatedPosts: PopulatedPost[];
  setFocusedPost?: (config: MapboxGL.CameraStop | MapboxGL.CameraStops) => void;
  onSwipeDown: () => void;
  onRefresh: () => void;
}

function PostsModal(props: PostsModalProps): JSX.Element {
  const { populatedPosts, setFocusedPost, onSwipeDown, onRefresh } = props;
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const [feed, setFeed] = React.useState<PopulatedPost[]>(populatedPosts);
  const flatlist = React.useRef<FlatList<PopulatedPost>>(null);
  const navigation = useNavigation();

  const onUsernameClick = React.useCallback((id: string) => {
    Promise.all([getUser(id), searchPosts(`user=${id}`)])
      .then((values) => {
        navigation.navigate('Map', { user: values[0].data, postsFromSearch: values[1].data });
      })
      .catch((error: AxiosError) => {
        // TODO: handle error
        console.log(error);
      });
  }, []);

  React.useEffect(() => {
    setFeed(populatedPosts);
    flatlist.current?.scrollToIndex({ index: 0, animated: false });
  }, [populatedPosts]);

  // track the current post being viewed
  const onViewableItemsChanged = React.useRef(({ changed }: { changed: any }) => {
    if (changed.length > 0 && setFocusedPost) {
      setFocusedPost({
        centerCoordinate: [
          (changed[0].item as Post).location.coordinates[0],
          (changed[0].item as Post).location.coordinates[1] - 0.02,
        ],
        zoomLevel: 12,
        animationMode: 'easeTo',
      });
    }
  });

  const keyExtractor = React.useCallback((item: PopulatedPost): string => item._id, []);

  return (
    <Modal onClose={onSwipeDown}>
      <FlatList
        ref={flatlist}
        style={styles.container}
        data={feed}
        extraData={feed[0]._id}
        renderItem={({ item }) => <Post post={item} user={item.owner} onClick={onUsernameClick} />}
        keyExtractor={keyExtractor}
        refreshing={refreshing}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 50,
        }}
        onRefresh={() => {
          setRefreshing(true);
          onRefresh();
          RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
          setRefreshing(false);
        }}
      />
    </Modal>
  );
}

export default React.memo(PostsModal);
