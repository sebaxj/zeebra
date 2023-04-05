import React from 'react';
import {
  Alert,
  FlatList,
  Image,
  Keyboard,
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
import AntDesign from 'react-native-vector-icons/AntDesign';
import axios, { AxiosError, AxiosResponse } from 'axios';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { postImage } from '../api/zeebra.api';
import { horizontalScale, moderateScale, scaleFont, verticalScale } from '../util/Metrics';
import debounce from '../util/Debounce';
import Loading from './Loading';
import { useLocation } from './LocationProvider';
import { Forward, Location } from './icons';
import CustomHeader from './CustomHeader';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  imageContainer: {
    alignItems: 'center',
    paddingHorizontal: horizontalScale(16),
    paddingVertical: verticalScale(12),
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
  postButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#B6465F',
    paddingHorizontal: horizontalScale(32),
    paddingVertical: verticalScale(12),
    borderRadius: moderateScale(8),
    gap: horizontalScale(10),
    shadowColor: '#000000',
    shadowOpacity: 0.8,
    shadowRadius: 2,
    shadowOffset: {
      height: 1,
      width: 1,
    },
  },
  postButtonContainer: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    right: horizontalScale(16),
    bottom: verticalScale(24),
  },
  segmentContainer: {
    backgroundColor: '#F8F8FF',
    marginHorizontal: horizontalScale(16),
  },
  locationSegmentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textInput: {
    width: '80%',
    fontFamily: 'SpaceGrotesk-Regular',
    paddingVertical: verticalScale(16),
  },
  listItem: {
    marginTop: verticalScale(16),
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
        <Text style={{ fontFamily: 'SpaceGrotesk-Regular' }}>{displayName}</Text>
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
  const {
    route: {
      params: { data },
    },
    navigation,
  } = props;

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

  // set location
  React.useEffect(() => {
    setLoading(true);
    axios
      .get(
        `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
          userLocation[1],
        )}&lon=${encodeURIComponent(
          userLocation[0],
        )}&format=geojson&limit=8&namedetails=1&addressdetails=1
`,
      )
      .then((response: AxiosResponse) => {
        setLocation(
          (response.data as FeatureCollection).features[0].geometry.coordinates as [number, number],
        );
        setSearch((response.data as FeatureCollection).features[0].properties.namedetails.name);
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader
        title="NEW POST"
        onBack={() => navigation.goBack()}
        marginTop={verticalScale(12)}
      />
      {error ? (
        <View style={styles.errorSection}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
      <KeyboardAwareScrollView>
        <View style={styles.imageContainer}>
          <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
            <Image source={{ uri: data.uri }} style={{ width: '100%', aspectRatio: 1 }} />
          </TouchableWithoutFeedback>
        </View>
        <View style={styles.segmentContainer}>
          <View style={styles.locationSegmentContent}>
            <TextInput
              style={styles.textInput}
              maxLength={40}
              placeholder="Add location"
              placeholderTextColor="#7C7C83"
              onChangeText={(newText) => {
                getAutocomplete(newText);
                setSearch(newText);
              }}
              value={search}
              enablesReturnKeyAutomatically
            />
            <Location size={scaleFont(24)} color="#7C7C83" />
          </View>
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
        </View>
        <View style={styles.segmentContainer}>
          <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
            <TextInput
              maxLength={360}
              multiline
              style={styles.textInput}
              placeholder="Add a caption..."
              placeholderTextColor="#7C7C83"
              onChangeText={(newText) => setText(newText)}
              enablesReturnKeyAutomatically
              value={text}
            />
          </TouchableWithoutFeedback>
        </View>
      </KeyboardAwareScrollView>
      <View style={styles.postButtonContainer}>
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
          style={styles.postButton}
        >
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: scaleFont(17),
              fontFamily: 'SpaceGrotesk-Bold',
              letterSpacing: scaleFont(1.5),
            }}
          >
            POST
          </Text>
          <Forward size={scaleFont(16)} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default CreatePost;
