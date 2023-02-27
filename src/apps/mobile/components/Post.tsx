import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  State,
  TapGestureHandler,
  TapGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { Avatar } from 'react-native-ios-kit';
import {
  getLikedPosts,
  getSavedPosts,
  likePost,
  savePost,
  unlikePost,
  unsavePost,
} from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';

const styles = StyleSheet.create({
  postActions: {
    flex: 1,
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
    paddingVertical: verticalScale(10),
    paddingHorizontal: horizontalScale(10),
    gap: horizontalScale(10),
    position: 'absolute',
    height: '100%',
  },
  postActionIcons: {
    alignItems: 'center',
  },
  postHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginHorizontal: horizontalScale(20),
    marginVertical: verticalScale(10),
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

function Post({
  item,
  username,
  profilePicture,
  width,
  height,
}: {
  item: Post | PopulatedPost;
  username: string;
  profilePicture: string;
  width: number;
  height: number;
}): JSX.Element {
  const [liked, setLiked] = React.useState<boolean>(false);
  const [saved, setSaved] = React.useState<boolean>(false);

  // like/unlike on double tap
  const doubleTapRef = React.createRef<TapGestureHandler>();
  const onDoubleTap = React.useCallback(
    (event: TapGestureHandlerStateChangeEvent) => {
      if (event.nativeEvent.state === State.ACTIVE) {
        if (liked) {
          unlikePost(item._id)
            .then(() => setLiked(false))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        } else {
          likePost(item._id)
            .then(() => setLiked(true))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        }
      }
    },
    [item._id, liked],
  );

  React.useEffect(() => {
    // check if post is liked
    getLikedPosts()
      .then((posts: ApiResponse) => {
        const foundPost: Post | undefined = posts.data.find((post: Post) => post._id === item._id);
        if (foundPost) setLiked(true);
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
      });

    // check if post is saved
    getSavedPosts()
      .then((posts: ApiResponse) => {
        const foundPost: Post | undefined = posts.data.find((post: Post) => post._id === item._id);
        if (foundPost) setSaved(true);
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
      });
  }, [liked, saved, item._id]);

  return (
    <View style={{ marginBottom: verticalScale(2) }}>
      <View style={styles.postHeader}>
        <View style={{ marginRight: horizontalScale(10) }}>
          <Avatar
            size={moderateScale(40)}
            url={`https://cdn.zeebra.app/profile-pictures/${profilePicture}-50`}
          />
        </View>
        <View style={styles.postTitle}>
          <Text>{username}</Text>
          <Text>{item.properties.name}</Text>
        </View>
      </View>
      <View>
        <TapGestureHandler ref={doubleTapRef} numberOfTaps={2} onHandlerStateChange={onDoubleTap}>
          <Image
            source={{ uri: `https://cdn.zeebra.app/posts/${item.mediaKey}-500` }}
            style={{
              width,
              height,
            }}
          />
        </TapGestureHandler>
        <View style={styles.postActions}>
          <View>
            {liked ? (
              <FontAwesome
                name="heart"
                onPress={() => {
                  unlikePost(item._id)
                    .then(() => setLiked(false))
                    .catch((err: unknown) => {
                      // TODO: Show error
                      console.log(err);
                    });
                }}
                size={scaleFont(30)}
                color="#EC555E"
              />
            ) : (
              <FontAwesome
                name="heart-o"
                onPress={() => {
                  likePost(item._id)
                    .then(() => setLiked(true))
                    .catch((err: unknown) => {
                      // TODO: Show error
                      console.log(err);
                    });
                }}
                size={scaleFont(30)}
                color="#FFFFFF"
              />
            )}
          </View>
          <View style={styles.postActionIcons}>
            {saved ? (
              <FontAwesome
                name="bookmark"
                onPress={() => {
                  unsavePost(item._id)
                    .then(() => setSaved(false))
                    .catch((err: unknown) => {
                      // TODO: Show error
                      console.log(err);
                    });
                }}
                size={scaleFont(30)}
                color="#EC555E"
              />
            ) : (
              <FontAwesome
                name="bookmark-o"
                onPress={() => {
                  savePost(item._id)
                    .then(() => setSaved(true))
                    .catch((err: unknown) => {
                      // TODO: Show error
                      console.log(err);
                    });
                }}
                size={scaleFont(30)}
                color="#FFFFFF"
              />
            )}
          </View>
        </View>
      </View>
      <View style={styles.postFooter}>
        {item.caption ? <Text style={{ fontWeight: 'bold' }}>{item.owner.username}</Text> : null}
        {item.caption ? <Text>{item.caption}</Text> : null}
      </View>
    </View>
  );
}

export default React.memo(Post);
