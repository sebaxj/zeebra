import { memo, useEffect, useMemo } from 'react';
import { Feature, Event } from '~/types';
import { useGetFeaturesFromAddress } from '~/utils/hooks';
import { formatFeatureLocationName, getBoundingBox } from '~/utils/util';
import { Location } from '~/icons';

interface LocationListProps {
  location: string;
  userLocation?: [number, number];
  onSelect: React.Dispatch<React.SetStateAction<Partial<Event>>>;
}

interface RenderLocationProps {
  item: Feature;
  onSelect: React.Dispatch<React.SetStateAction<Partial<Event>>>;
  onClear: () => void;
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
  onClear,
}: RenderLocationProps): JSX.Element {
  const displayName: string = formatFeatureLocationName(item);

  return (
    <div
      className="my-2 flex flex-row items-center gap-2"
      onClick={() => {
        onSelect((prev) => ({
          ...prev,
          location: {
            type: 'Point',
            coordinates: [item.geometry.coordinates[0], item.geometry.coordinates[1]],
          },
          address: displayName,
        }));
        onClear();
      }}
    >
      <div>
        <Location size={18} color="#7A7A7A" />
      </div>
      {displayName}
    </div>
  );
}, componentPropsIsEqual);

function LocationList(props: LocationListProps): JSX.Element {
  const { location, onSelect, userLocation } = props;
  const boundingBox: [[number, number], [number, number]] | undefined = useMemo(() => {
    if (userLocation) {
      return getBoundingBox(userLocation);
    }
    return undefined;
  }, [userLocation]);
  const [getFeaturesFromAddress, { features, error, setFeatures }] = useGetFeaturesFromAddress();

  useEffect(() => {
    // if location is less than 3 characters, return
    if (location.length < 3) return;

    const controller: AbortController = new AbortController();

    getFeaturesFromAddress(location, controller, boundingBox);

    return () => {
      // cancel in-flight request
      controller.abort();
    };
  }, [location, boundingBox]);

  useEffect(() => {
    if (error) {
      alert(`Oops, our bad...\n${error}`);
    }
  }, [error]);

  return (
    <div>
      {features.map((feature: Feature) => (
        <RenderLocation
          key={feature.properties.osm_id + feature.properties.place_id}
          item={feature}
          onSelect={onSelect}
          onClear={() => setFeatures([])}
        />
      ))}
    </div>
  );
}

export default memo(LocationList);
