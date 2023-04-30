import { AxiosError } from 'axios';
import React from 'react';
import { Text } from 'react-native';
import { getEvent } from '../api/zeebra.api';
import Loading from './Loading';
import Modal from './Modal';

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
      <Text>{event?._id}</Text>
    </Modal>
  );
}
