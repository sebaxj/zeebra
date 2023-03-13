import React from 'react';
import {
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios, { AxiosError, AxiosResponse } from 'axios';
import { postImage } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import debounce from '../util/Debounce';
import Loading from './Loading';
import { useLocation } from './LocationProvider';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1, // pushes footer to the bottom of the outer container
  },
  postCaption: {
    borderBottomColor: '#DEDEDE',
    borderBottomWidth: moderateScale(1),
    flexDirection: 'row',
    paddingHorizontal: horizontalScale(20),
    paddingVertical: verticalScale(10),
  },
  optionsSection: {
    justifyContent: 'center',
    borderBottomColor: '#DEDEDE',
    borderBottomWidth: moderateScale(1),
    paddingHorizontal: horizontalScale(20),
    paddingVertical: verticalScale(10),
    marginHorizontal: horizontalScale(6),
    marginVertical: verticalScale(2),
  },
  postButton: {
    justifyContent: 'center',
    alignItems: 'center',
    height: verticalScale(80),
    backgroundColor: '#EC555E',
  },
  errorSection: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'red',
    paddingVertical: verticalScale(10),
    paddingHorizontal: horizontalScale(20),
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: scaleFont(14),
    fontFamily: 'SpaceGrotesk-Regular',
  },
  searchTextInput: {
    flex: 1,
    fontFamily: 'SpaceGrotesk-Regular',
  },
  locationSearchBar: {
    flexDirection: 'column',
  },
  locationSegmentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listItem: {
    marginVertical: verticalScale(6),
  },
});

function keyExtractor(item: Feature): string {
  return `${item.properties.place_id}`;
}

const RenderItem = React.memo(
  ({
    item,
    setLocation,
    onSelect,
    setAutocomplete,
  }: {
    item: Feature;
    setLocation: (coordinates: number[]) => void;
    onSelect: (text: string) => void;
    setAutocomplete: (features: Feature[]) => void;
  }): JSX.Element => {
    // return place item
    let displayName: string;
    if (item.properties.type === 'administrative') {
      // place is a city, state, or country
      const dataArr: string[] = [
        item.properties.namedetails.name,
        item.properties.address.county,
        item.properties.address.state,
      ].filter((entry) => entry !== undefined);
      displayName = dataArr.join(', ');
    } else {
      // else, return data as the name, city, and state
      const dataArr: string[] = [
        item.properties.namedetails.name,
        item.properties.address.village || item.properties.address.county,
        item.properties.address.state,
      ].filter((entry) => entry !== undefined);
      displayName = dataArr.join(', ');
    }

    return (
      <TouchableOpacity
        onPress={() => {
          setLocation(item.geometry.coordinates);
          onSelect(displayName);
          setAutocomplete([]);
        }}
        style={styles.listItem}
      >
        <View>
          <Text style={{ fontFamily: 'SpaceGrotesk-Regular' }}>{displayName}</Text>
        </View>
      </TouchableOpacity>
    );
  },
);

type CreatePostProps = NativeStackScreenProps<NavigationTypes.CameraStackParamList, 'CreatePost'>;

function CreatePost(props: CreatePostProps): JSX.Element {
  // track caption text
  const [text, setText] = React.useState<string>('');
  const [error, setError] = React.useState<string>('');
  const [location, setLocation] = React.useState<number[]>([]);
  const [autocomplete, setAutocomplete] = React.useState<Feature[]>([]);
  const [search, setSearch] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const { userLocation, getBoundingBox } = useLocation();

  const getAutocomplete = React.useCallback(
    debounce(async (searchString: string): Promise<void> => {
      try {
        // get bounding box
        const boundingBox: [number, number][] = getBoundingBox(userLocation);

        // query places
        const featureCollection: AxiosResponse = await axios.get(
          // eslint-disable-next-line max-len
          `https://nominatim.openstreetmap.org/search?q=${searchString}&format=geojson&limit=8&namedetails=1&addressdetails=1&viewbox=${encodeURIComponent(
            boundingBox[0][0],
          )},${encodeURIComponent(boundingBox[0][1])},${encodeURIComponent(
            boundingBox[1][0],
          )},${encodeURIComponent(boundingBox[1][1])}&bounded=0`,
        );

        setAutocomplete((featureCollection.data as FeatureCollection).features);
      } catch (err: unknown) {
        // TODO: implement error handling
        console.log((err as AxiosError).name);
        throw new Error((err as AxiosError).message);
      }
    }, 600),
    [],
  );

  const {
    route: {
      params: { data },
    },
    navigation,
  } = props;

  if (loading) return <Loading />;

  return (
    <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView style={styles.contentContainer} behavior="height">
          {error ? (
            <View style={styles.errorSection}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <View style={styles.postCaption}>
            <Image
              source={{ uri: data.uri }}
              style={{ height: horizontalScale(100), width: horizontalScale(100) }}
            />
            <TextInput
              maxLength={360}
              style={{
                flex: 1,
                marginLeft: horizontalScale(10),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
              placeholder="Add a caption..."
              placeholderTextColor="#A6A6A6"
              onChangeText={(newText) => setText(newText)}
              enablesReturnKeyAutomatically
              value={text}
            />
          </View>
          <View style={styles.optionsSection}>
            <View style={styles.locationSegmentContent}>
              <TextInput
                style={styles.searchTextInput}
                maxLength={40}
                placeholder="Add Location"
                placeholderTextColor="#A6A6A6"
                onChangeText={(newText) => {
                  getAutocomplete(newText);
                  setSearch(newText);
                }}
                value={search}
                enablesReturnKeyAutomatically
              />
              <Ionicons
                style={{ marginHorizontal: horizontalScale(6) }}
                name="location-outline"
                size={scaleFont(20)}
              />
            </View>
            {search ? (
              <FlatList
                data={autocomplete}
                renderItem={({ item }) => (
                  <RenderItem
                    item={item}
                    setLocation={setLocation}
                    onSelect={setSearch}
                    setAutocomplete={setAutocomplete}
                  />
                )}
                keyExtractor={keyExtractor}
              />
            ) : null}
          </View>
          {/*
        // TODO: implement tags
        <View style={styles.optionsSection}>
          <TouchableOpacity onPress={() => console.log('add tags')}>
            <Text>Add Tags</Text>
          </TouchableOpacity>
        </View>
        */}
        </KeyboardAvoidingView>
        <TouchableOpacity
          onPress={() => {
            if (typeof location[0] !== 'number' ?? typeof location[1] !== 'number') {
              setError('Please set a location');
              return;
            }
            if (!data) {
              navigation.navigate('Camera');
            }

            setLoading(true);
            postImage(data.uri, [location[0], location[1]], text, search)
              .then(() => {
                setLoading(false);
                Alert.alert('Congratulations!', 'Your post has been created.', [
                  { text: 'OK', onPress: () => navigation.navigate('Camera') },
                ]);
              })
              .catch((err: AxiosError) => {
                // TODO: implement handler
                setLoading(false);
                console.log(err.message);
                setError('Error posting image');
              });
          }}
        >
          <View style={styles.postButton}>
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: scaleFont(24),
                fontFamily: 'SpaceGrotesk-Regular',
              }}
            >
              Post
            </Text>
          </View>
        </TouchableOpacity>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

export default CreatePost;
