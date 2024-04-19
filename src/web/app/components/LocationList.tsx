import axios from 'axios';
import { memo, useEffect } from 'react';
import { Feature, Event } from '~/types';
import { useGetFeaturesFromAddress } from '~/utils/hooks';
import styles from '~/styles/locationList.module.css';

interface LocationListProps {
  location: string;
  onSelect: React.Dispatch<React.SetStateAction<Partial<Event>>>;
}

interface RenderLocationProps {
  item: Feature;
  onSelect: React.Dispatch<React.SetStateAction<Partial<Event>>>;
}

/**
 * Memoization equality function for the memeoized components
 * @param prevProps - previous props
 * @param nextProps - next props
 * @returns {boolean} - true if the props are equal, false otherwise
 */
function componentPropsIsEqual(
  prevProps: RenderLocationProps,
  nextProps: RenderLocationProps,
): boolean {
  if ('item' in prevProps && 'item' in nextProps) {
    // arguments are both RenderLocationProps
    return prevProps.item.properties.place_id === nextProps.item.properties.place_id;
  }

  // default
  return false;
}

/**
 * Location component for flatlist rendering below search bar
 */
const RenderLocation = memo(function RenderLocation({
  item,
  onSelect,
}: RenderLocationProps): JSX.Element {
  // return place item
  let displayName: string;
  if (item.properties.type === 'administrative') {
    // place is a city, state, or country
    const dataArr: string[] = [item.properties.namedetails.name, item.properties.address.state];
    displayName = dataArr.join(', ');
  } else {
    // else, return display_name
    displayName = item.properties.display_name;
  }

  return (
    <div
      className={styles.locationItem}
      onClick={() => {
        onSelect((prev) => ({
          ...prev,
          location: {
            type: 'Point',
            coordinates: [item.geometry.coordinates[0], item.geometry.coordinates[1]],
          },
          address: displayName,
        }));
      }}
    >
      {displayName}
    </div>
  );
}, componentPropsIsEqual);

function LocationList(props: LocationListProps): JSX.Element {
  const { location, onSelect } = props;
  const [getFeaturesFromAddress, { features, error }] = useGetFeaturesFromAddress();

  useEffect(() => {
    const source = axios.CancelToken.source();
    getFeaturesFromAddress(location, source.token);

    return () => {
      // cancel in-flight request
      source.cancel();
    };
  }, [location]);

  useEffect(() => {
    if (error) {
      alert(`Oops, our bad...\n${error}`);
    }
  }, [error]);

  return (
    <div>
      {features.map((feature: Feature) => (
        <RenderLocation key={feature.properties.osm_id} item={feature} onSelect={onSelect} />
      ))}
    </div>
  );
}

export default memo(LocationList);
