import React from 'react';
import { Image, StyleSheet, Text, View, Modal, TouchableOpacity, Alert } from 'react-native';
import {
  State,
  TapGestureHandler,
  TapGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Octicons from 'react-native-vector-icons/Octicons';
import Entypo from 'react-native-vector-icons/Entypo';
import { Avatar } from 'react-native-ios-kit';
import { AxiosError } from 'axios';
import RNReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {
  deletePost,
  getLikedPosts,
  getSavedPosts,
  likePost,
  savePost,
  unlikePost,
  unsavePost,
} from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import { useAppSelector } from '../redux/hooks';

const hapticOptions: { enableVibrateFallback: boolean; ignoreAndroidSystemSettings: boolean } = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const styles = StyleSheet.create({
  container: {
    marginTop: verticalScale(32),
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: moderateScale(8),
  },
  content: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  actions: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: verticalScale(6),
    padding: horizontalScale(6),
  },
  header: {
    flexDirection: 'row',
    marginBottom: verticalScale(12),
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(12),
  },
  headerRight: {
    justifyContent: 'center',
  },
  footer: {
    gap: horizontalScale(8),
    marginTop: verticalScale(8),
  },
  caption: {
    flexDirection: 'row',
    gap: horizontalScale(8),
  },
  likes: {
    flexDirection: 'row',
    gap: horizontalScale(8),
  },
  deleteText: {
    fontSize: scaleFont(17),
    color: '#FF0000',
    fontFamily: 'SpaceGrotesk-Regular',
  },
  modalContent: {
    marginHorizontal: horizontalScale(10),
    marginVertical: verticalScale(10),
    borderRadius: moderateScale(20),
    paddingHorizontal: horizontalScale(20),
    paddingVertical: verticalScale(20),
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(10),
  },
});

function ParsedText({ text }: { text: string }): JSX.Element {
  const emojiRe =
    // eslint-disable-next-line
    /(?:[\u2700-\u27bf]|(?:\ud83c[\udde6-\uddff]){2}|[\ud800-\udbff][\udc00-\udfff]|[\u0023-\u0039]\ufe0f?\u20e3|\u3299|\u3297|\u303d|\u3030|\u24c2|\ud83c[\udd70-\udd71]|\ud83c[\udd7e-\udd7f]|\ud83c\udd8e|\ud83c[\udd91-\udd9a]|\ud83c[\udde6-\uddff]|[\ud83c[\ude01-\ude02]|\ud83c\ude1a|\ud83c\ude2f|[\ud83c[\ude32-\ude3a]|[\ud83c[\ude50-\ude51]|\u203c|\u2049|[\u25aa-\u25ab]|\u25b6|\u25c0|[\u25fb-\u25fe]|\u00a9|\u00ae|\u2122|\u2139|\ud83c\udc04|[\u2600-\u26FF]|\u2b05|\u2b06|\u2b07|\u2b1b|\u2b1c|\u2b50|\u2b55|\u231a|\u231b|\u2328|\u23cf|[\u23e9-\u23f3]|[\u23f8-\u23fa]|\ud83c\udccf|\u2934|\u2935|[\u2190-\u21ff])/g;
  const emojis: RegExpMatchArray | null = text.match(emojiRe);
  const strings: string[] = text.split(emojiRe);

  function renderEmoji(index: number): JSX.Element | null {
    if (emojis === null) {
      return null;
    }

    return <Text style={{ fontFamily: 'System' }}>{emojis[index]}</Text>;
  }

  return (
    <Text style={{ flex: 1, flexWrap: 'nowrap' }}>
      {strings.map((value, index) => (
        <Text style={{ fontSize: scaleFont(15), fontFamily: 'SpaceGrotesk-Light' }} key={index}>
          {value}
          {renderEmoji(index)}
        </Text>
      ))}
    </Text>
  );
}

function PostModal({
  userId,
  postId,
  setLoading,
  setModalVisible,
}: {
  userId: string;
  postId: string;
  setLoading: (value: boolean) => void;
  setModalVisible: (value: boolean) => void;
}): JSX.Element {
  const jwt: Jwt = useAppSelector((state) => state.authentication.jwt) as Jwt;

  if (jwt.id === userId) {
    return (
      <TouchableOpacity
        style={styles.modalContent}
        onPress={() => {
          Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
            { text: 'Cancel', style: 'cancel', onPress: () => setModalVisible(false) },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => {
                setLoading(true);
                deletePost(postId)
                  .then(() => {
                    Alert.alert('Success!', 'Post deleted.', [
                      { text: 'OK', onPress: () => setModalVisible(false) },
                    ]);
                  })
                  .catch((err: AxiosError) => {
                    Alert.alert('Oops, our bad!', err.message, [
                      { text: 'OK', onPress: () => setModalVisible(false) },
                    ]);
                  })
                  .finally(() => setLoading(false));
              },
            },
          ]);
        }}
      >
        <Octicons name="trash" size={scaleFont(20)} color="#FF0000" />
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={{ ...styles.modalContent, justifyContent: 'center' }}>
      <Text
        style={{
          fontSize: scaleFont(17),
          fontFamily: 'SpaceGrotesk-Bold',
        }}
      >
        No actions available on this post.
      </Text>
    </View>
  );
}

function Post({
  post,
  user,
  onClick,
}: {
  post: PopulatedPost;
  user: User;
  onClick?: (id: string) => void;
}): JSX.Element {
  const [liked, setLiked] = React.useState<boolean>(false);
  const [saved, setSaved] = React.useState<boolean>(false);
  const [numberOfLikes, setNumberOfLikes] = React.useState<number>(post.numberOfLikes);
  const [modalVisible, setModalVisible] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);

  // like/unlike on double tap
  const doubleTapRef = React.createRef<TapGestureHandler>();
  const onDoubleTap = React.useCallback(
    (event: TapGestureHandlerStateChangeEvent) => {
      if (event.nativeEvent.state === State.ACTIVE) {
        if (liked) {
          unlikePost(post._id)
            .then(() => {
              setNumberOfLikes(numberOfLikes - 1);
              setLiked(false);
            })
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        } else {
          likePost(post._id)
            .then(() => {
              setNumberOfLikes(numberOfLikes + 1);
              setLiked(true);
            })
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        }
      }
    },
    [liked],
  );

  React.useEffect(() => {
    // check if post is saved
    getSavedPosts()
      .then((posts: ApiResponse) => {
        const foundPost: Post | undefined = posts.data.find((p: Post) => p._id === post._id);
        if (foundPost) setSaved(true);
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
      });
  }, [saved]);

  React.useEffect(() => {
    // check if post is liked
    getLikedPosts()
      .then((posts: ApiResponse) => {
        const foundPost: Post | undefined = posts.data.find((p: Post) => p._id === post._id);
        if (foundPost) setLiked(true);
      })
      .catch((err: unknown) => {
        // TODO: handle error
        console.log(err);
      });

    // get number of likes for post
  }, [liked]);

  return (
    <View style={styles.container}>
      <Modal
        animationType="slide"
        presentationStyle="pageSheet"
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        {loading ? (
          <Loading />
        ) : (
          <PostModal
            userId={user._id}
            postId={post._id}
            setLoading={setLoading}
            setModalVisible={setModalVisible}
          />
        )}
      </Modal>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (onClick) {
              RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
              onClick(user._id);
            }
          }}
        >
          <View style={styles.headerLeft}>
            <Avatar
              size={horizontalScale(48)}
              url={`https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-250`}
            />
            <View>
              <Text style={{ fontFamily: 'SpaceGrotesk-Bold', fontSize: scaleFont(15) }}>
                {user.username}
              </Text>
              <Text style={{ fontFamily: 'SpaceGrotesk-Light', fontSize: scaleFont(13) }}>
                {post.properties.name.split(', ')[0].length > 32
                  ? `${post.properties.name.split(', ')[0].slice(0, 32)}...`
                  : post.properties.name.split(', ')[0]}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <Entypo
            name="dots-three-horizontal"
            size={scaleFont(24)}
            color="black"
            onPress={() => {
              setModalVisible(true);
            }}
          />
        </View>
      </View>
      <TapGestureHandler ref={doubleTapRef} numberOfTaps={2} onHandlerStateChange={onDoubleTap}>
        <View>
          <Image
            source={{ uri: `https://cdn.zeebra.app/posts/${post.mediaKey}-500` }}
            style={styles.image}
          />
          <View style={styles.content}>
            <View style={styles.actions}>
              {liked ? (
                <FontAwesome
                  name="heart"
                  onPress={() => {
                    RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
                    unlikePost(post._id)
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
                    RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
                    likePost(post._id)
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
              {saved ? (
                <FontAwesome
                  name="bookmark"
                  onPress={() => {
                    RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
                    unsavePost(post._id)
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
                    RNReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
                    savePost(post._id)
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
      </TapGestureHandler>
      <View style={styles.footer}>
        <View style={styles.likes}>
          <Text style={{ fontSize: scaleFont(15), fontFamily: 'SpaceGrotesk-Bold' }}>
            {numberOfLikes}
          </Text>
          <Text style={{ fontSize: scaleFont(15), fontFamily: 'SpaceGrotesk-Light' }}>Likes</Text>
        </View>
        <View style={styles.caption}>
          {post.caption ? (
            <TouchableOpacity onPress={() => onClick && onClick(user._id)}>
              <Text style={{ fontSize: scaleFont(15), fontFamily: 'SpaceGrotesk-Bold' }}>
                {user.username}
              </Text>
            </TouchableOpacity>
          ) : null}
          {post.caption ? <ParsedText text={post.caption} /> : null}
        </View>
      </View>
    </View>
  );
}

export default React.memo(Post);
