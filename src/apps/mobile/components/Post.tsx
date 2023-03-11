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
import { useAuth } from '../auth/AuthProvider';

const styles = StyleSheet.create({
  container: {},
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: horizontalScale(12),
  },
  // postActions: {
  //   alignSelf: 'flex-end',
  //   justifyContent: 'flex-end',
  //   paddingVertical: verticalScale(10),
  //   paddingHorizontal: horizontalScale(10),
  //   gap: horizontalScale(10),
  //   position: 'absolute',
  //   height: '100%',
  //   backgroundColor: 'red',
  // },
  // postActionIcons: {
  //   alignItems: 'center',
  // },
  // postHeader: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   justifyContent: 'space-between',
  //   paddingHorizontal: horizontalScale(10),
  //   marginVertical: verticalScale(10),
  // },
  // headerContent: {
  //   flexDirection: 'row',
  //   gap: horizontalScale(8),
  //   flex: 1,
  // },
  // postTitle: {
  //   flex: 1,
  //   flexDirection: 'column',
  //   alignItems: 'flex-start',
  //   justifyContent: 'center',
  // },
  // postFooter: {
  //   flexDirection: 'row',
  //   gap: horizontalScale(10),
  //   marginTop: verticalScale(4),
  //   width: '95%',
  //   alignSelf: 'center',
  // },
  deleteText: {
    fontSize: scaleFont(17),
    color: '#FF0000',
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

function Post({ post, user }: { post: Post; user: User }): JSX.Element {
  const [liked, setLiked] = React.useState<boolean>(false);
  const [saved, setSaved] = React.useState<boolean>(false);
  const [modalVisible, setModalVisible] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const { decodeJWT } = useAuth();

  // like/unlike on double tap
  const doubleTapRef = React.createRef<TapGestureHandler>();
  const onDoubleTap = React.useCallback(
    (event: TapGestureHandlerStateChangeEvent) => {
      if (event.nativeEvent.state === State.ACTIVE) {
        if (liked) {
          unlikePost(post._id)
            .then(() => setLiked(false))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        } else {
          likePost(post._id)
            .then(() => setLiked(true))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        }
      }
    },
    [post._id, liked],
  );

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
  }, [liked, saved, post._id]);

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
                    deletePost(post._id)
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
        )}
      </Modal>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Avatar
            size={horizontalScale(48)}
            url={`https://cdn.zeebra.app/profile-pictures/${user.profilePicture}-50`}
          />
          <View>
            <Text style={{ fontFamily: 'SpaceGrotesk-Bold', fontSize: scaleFont(15) }}>
              {user.username}
            </Text>
            <Text style={{ fontFamily: 'SpaceGrotesk-Light', fontSize: scaleFont(13) }}>
              {/* TODO: how should we display the location? */}
              {post.properties.name.split(', ')[0]}{' '}
            </Text>
          </View>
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
    </View>
  );
}

/*
function Post({
  post,
  user,
}: {
  post: Post;
  user: User
}): JSX.Element {
  const [liked, setLiked] = React.useState<boolean>(false);
  const [saved, setSaved] = React.useState<boolean>(false);
  const [modalVisible, setModalVisible] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const { decodeJWT } = useAuth();

  // like/unlike on double tap
  const doubleTapRef = React.createRef<TapGestureHandler>();
  const onDoubleTap = React.useCallback(
    (event: TapGestureHandlerStateChangeEvent) => {
      if (event.nativeEvent.state === State.ACTIVE) {
        if (liked) {
          unlikePost(post._id)
            .then(() => setLiked(false))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        } else {
          likePost(post._id)
            .then(() => setLiked(true))
            .catch((err: unknown) => {
              // TODO: Show error
              console.log(err);
            });
        }
      }
    },
    [post._id, liked],
  );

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
  }, [liked, saved, post._id]);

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
                    deletePost(post._id)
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
        )}
      </Modal>
      <View style={styles.postHeader}>
        <View style={styles.headerContent}>
          <Avatar
            size={moderateScale(40)}
            url={`https://cdn.zeebra.app/profile-pictures/${profilePicture}-50`}
          />
          <View style={styles.postTitle}>
            <Text style={{ fontSize: scaleFont(17), fontWeight: 'bold' }}>{username}</Text>
            <Text style={{ fontSize: scaleFont(13) }}>{item.properties.name}</Text>
          </View>
        </View>
        <Entypo
          name="dots-three-horizontal"
          size={scaleFont(20)}
          color="black"
          onPress={() => {
            if (typeof item.owner === 'string') {
              if (decodeJWT().id === item.owner) setModalVisible(true);
            } else if (decodeJWT().id === item.owner._id) setModalVisible(true);
          }}
        />
      </View>
      <View>
        <TapGestureHandler ref={doubleTapRef} numberOfTaps={2} onHandlerStateChange={onDoubleTap}>
          <View>
            <Image
              source={{ uri: `https://cdn.zeebra.app/posts/${item.mediaKey}-500` }}
              style={{
                width: '100%',
                aspectRatio: 1,
                borderRadius: moderateScale(8),
                alignSelf: 'center',
              }}
            />
            <View
              style={{
                position: 'absolute',
                // width,
                height,
                alignSelf: 'center',
                justifyContent: 'flex-end',
                alignItems: 'flex-end',
              }}
            >
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: verticalScale(6),
                  padding: horizontalScale(6),
                }}
              >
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
        </TapGestureHandler>
      </View>
      <View style={styles.postFooter}>
        {item.caption ? (
          <Text style={{ fontWeight: 'bold' }}>{(item.owner as PopulatedPost).username}</Text>
        ) : null}
        {item.caption ? <Text style={{ flex: 1, flexWrap: 'wrap' }}>{item.caption}</Text> : null}
      </View>
    </View>
  );
}
*/

export default React.memo(Post);
