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
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { horizontalScale, scaleFont, verticalScale } from '../util/Metrics';
import debounce from '../util/Debounce';
import Loading from './Loading';
import { Forward, Location } from './icons';
import CustomHeader from './CustomHeader';
import { usePostImageMutation } from '../redux/features/apiSlice';
import keyExtractor from '../util/keyExtractors';
import {
  useGetFeaturesFromCoordsQuery,
  useLazyGetFeaturesFromAddressQuery,
} from '../redux/features/geocodingApiSlice';
import { LocationState } from '../redux/features/locationSlice';
import { useAppSelector } from '../redux/hooks';
import Button from './Button';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8FF',
  },
  content: {
    paddingHorizontal: horizontalScale(16),
  },
  locationListItemContainer: {
    marginTop: verticalScale(16),
  },
  locationListItemText: {
    fontFamily: 'SpaceGrotesk-Regular',
    fontSize: scaleFont(13),
  },
  imageContainer: {
    alignItems: 'center',
    paddingVertical: verticalScale(12),
  },
  image: { width: '100%', aspectRatio: 1 },
  locationSegmentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  captionContainer: {
    borderTopWidth: 1,
    borderTopColor: '#AAAABB',
    paddingTop: verticalScale(3),
    marginTop: verticalScale(9),
  },
  textInput: {
    width: '80%',
    fontFamily: 'SpaceGrotesk-Regular',
  },
  postButtonContainer: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    bottom: verticalScale(24),
    right: horizontalScale(16),
  },
});

/**
 * Extract user-facing display name for a GeoJSON Feature
 * @param {Feature} feature - GeoJSON Feature
 * @returns {string} - user-facing display name
 */
function extractDisplayName(feature: Feature): string {
  if (feature.properties.type === 'administrative') {
    // place is a city, state, or country
    // return the name, county, and state
    const dataArr: string[] = [
      feature.properties.namedetails.name,
      feature.properties.address.county,
      feature.properties.address.state,
    ].filter((entry) => entry !== undefined);
    return dataArr.join(', ');
  }

  // else, return data as the name, city, and state
  const dataArr: string[] = [
    feature.properties.namedetails.name,
    feature.properties.address.village || feature.properties.address.county,
    feature.properties.address.state,
  ].filter((entry) => entry !== undefined);
  return dataArr.join(', ');
}

interface LocationListItemProps {
  item: Feature;
  setLocation: (coordinates: number[]) => void;
  onSelect: (text: string) => void;
  setAutocomplete: (features: Feature[]) => void;
}

/**
 * Memoization equality function for the memeoized components in the location dropdown
 * @param prevProps - previous props
 * @param nextProps - next props
 * @returns {boolean} - true if the props are equal, false otherwise
 */
function locationListItemsAreEqual(
  prevProps: LocationListItemProps,
  nextProps: LocationListItemProps,
): boolean {
  return prevProps.item.properties.place_id === nextProps.item.properties.place_id;
}

/**
 * LocationListItem component for the location dropdown
 */
const LocationListItem = React.memo(
  ({ item, setLocation, onSelect, setAutocomplete }: LocationListItemProps): JSX.Element => {
    // generate display name
    const displayName: string = extractDisplayName(item);

    return (
      <TouchableOpacity
        onPress={() => {
          setLocation(item.geometry.coordinates);
          onSelect(displayName);
          setAutocomplete([]);
        }}
        style={styles.locationListItemContainer}
      >
        <Text style={styles.locationListItemText}>{displayName}</Text>
      </TouchableOpacity>
    );
  },
  locationListItemsAreEqual,
);

type CreatePostProps = NativeStackScreenProps<NavigationTypes.CameraStackParamList, 'CreatePost'>;

/**
 * CreatePost component screen
 */
export default function CreatePost(props: CreatePostProps): JSX.Element {
  // track caption text
  const [text, setText] = React.useState<string>('');

  // location chosen to tag post with
  const [location, setLocation] = React.useState<number[]>([]);

  // location autocomplete list
  const [autocomplete, setAutocomplete] = React.useState<Feature[]>([]);

  // search  text
  const [search, setSearch] = React.useState<string>('');
  const userLocation: LocationState = useAppSelector((state) => state.location) as LocationState;
  const [postImage, { isLoading: postImageIsLoading }] = usePostImageMutation();

  // lazy query to translate an address into GeoJSON features
  const [getFeaturesFromAddress] = useLazyGetFeaturesFromAddressQuery();

  // populate search field with address of current user location
  const getFeaturesFromCoordsQuery = useGetFeaturesFromCoordsQuery(userLocation);
  const {
    route: {
      params: { data },
    },
    navigation,
  } = props;

  // debounce location geocoding autocomplete query
  const handleAutocomplete = React.useCallback(
    debounce(async (searchString): Promise<void> => {
      try {
        // query features from address, or hit cache is searchString has already been queried
        const features: Feature[] = await getFeaturesFromAddress(searchString, true).unwrap();
        setAutocomplete(features);
      } catch (err: unknown) {
        Alert.alert('Oops, our bad...', JSON.stringify(err));
      }
    }, 600),
    [],
  );

  // manage result from initial get features from coords query
  React.useEffect(() => {
    if (getFeaturesFromCoordsQuery.isSuccess) {
      setLocation(getFeaturesFromCoordsQuery.data[0].geometry.coordinates);
      setSearch(getFeaturesFromCoordsQuery.data[0].properties.namedetails.name);
    }
  }, [getFeaturesFromCoordsQuery.data, getFeaturesFromCoordsQuery.isSuccess]);

  if (postImageIsLoading || getFeaturesFromCoordsQuery.isLoading) return <Loading />;

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader
        title="NEW POST"
        onBack={() => navigation.goBack()}
        marginTop={verticalScale(12)}
      />
      <KeyboardAwareScrollView style={styles.content}>
        <View style={styles.imageContainer}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <Image source={{ uri: data.uri }} style={styles.image} />
          </TouchableWithoutFeedback>
        </View>
        <View>
          <View style={styles.locationSegmentContent}>
            <TextInput
              style={styles.textInput}
              maxLength={40}
              placeholder="Add location"
              placeholderTextColor="#7C7C83"
              onChangeText={(newText) => {
                handleAutocomplete(newText);
                setSearch(newText);
              }}
              value={search}
              enablesReturnKeyAutomatically
              returnKeyType="done"
            />
            <Location size={scaleFont(24)} color="#7C7C83" />
          </View>
          <FlatList
            data={autocomplete}
            renderItem={({ item }) => (
              <LocationListItem
                item={item}
                setLocation={setLocation}
                onSelect={setSearch}
                setAutocomplete={setAutocomplete}
              />
            )}
            keyExtractor={keyExtractor}
          />
        </View>
        <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
          <View style={styles.captionContainer}>
            <TextInput
              maxLength={360}
              multiline
              style={styles.textInput}
              placeholder="Add a caption..."
              placeholderTextColor="#7C7C83"
              onChangeText={(newText) => setText(newText)}
              value={text}
            />
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAwareScrollView>
      <View style={styles.postButtonContainer}>
        <Button
          onPress={() => {
            postImage({
              uri: data.uri,
              location: [location[0], location[1]],
              caption: text,
              name: search,
            })
              .unwrap()
              .then(() => {
                Alert.alert('Congratulations!', 'Your post has been created.', [
                  { text: 'OK', onPress: () => navigation.navigate('Map', {}) },
                ]);
              })
              .catch((err: unknown) => {
                Alert.alert('Oops, our bad...', JSON.stringify(err));
              });
          }}
          text="POST"
          active={data && typeof location[0] === 'number' && typeof location[1] === 'number'}
        >
          <Forward size={scaleFont(16)} color="white" />
        </Button>
      </View>
    </SafeAreaView>
  );
}
