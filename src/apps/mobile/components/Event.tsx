import { AxiosError } from 'axios';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getEvent } from '../api/zeebra.api';
import { horizontalScale, verticalScale } from '../util/Metrics';
import Loading from './Loading';
import Modal from './Modal';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: verticalScale(32),
    marginHorizontal: horizontalScale(16),
  },
});

interface EventProps {
  eventType: string;
  eventId: string;
  onSwipeDown: () => void;
}

export default function Event(props: EventProps): JSX.Element {
  const [loading, setLoading] = React.useState<boolean>(true);
  const [event, setEvent] = React.useState<EventDomain>();
  const { eventType, eventId, onSwipeDown } = props;

  // get event from params
  React.useEffect(() => {
    setLoading(true);
    getEvent(eventId)
      .then((response: ApiResponse) => {
        setEvent(response.data);
      })
      .catch((err: AxiosError) => {
        console.log(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [eventId]);

  if (loading) {
    return <Loading />;
  }

  return (
    <Modal onClose={onSwipeDown}>
      <View style={styles.container}>
        <Text>{event?._id}</Text>
      </View>
    </Modal>
  );
}
