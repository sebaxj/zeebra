import styles from '~/styles/userList.module.css';
import { useMemo } from 'react';
import UserListItem from '~/components/UserListItem';
import type { Event, User } from '~/types';

interface UserListProps {
  responses: Event['responses'];
  isHost: boolean;
  userId?: string;
}

export default function UserList(props: UserListProps): JSX.Element {
  const { responses, isHost, userId } = props;

  // whether or not the user has responded and is able to see the list of guests
  const hasResponded: boolean = useMemo(() => {
    return responses.some((response) => response.userId.id === userId);
  }, [responses, userId]);

  // guests who have responded yes
  const yesGuests: User[] = useMemo(() => {
    return responses
      .filter((response) => response.response === 'yes')
      .map((response) => response.userId);
  }, [responses]);

  // guests who have responded no
  const noGuests: User[] = useMemo(() => {
    return responses
      .filter((response) => response.response === 'no')
      .map((response) => response.userId);
  }, [responses]);

  return (
    <div className={styles.responseListContainer}>
      <div>
        <span className={styles.subHeader}>Going:</span>
        <div
          className={
            hasResponded || isHost
              ? styles.responseListContent
              : `${styles.blur} ${styles.responseListContent}`
          }
        >
          {yesGuests.length > 0 ? (
            yesGuests.map((user) => <UserListItem key={user.id} user={user} />)
          ) : (
            <p className={`${styles.subHeader} ${styles.centerText}`}>No one yet!</p>
          )}
        </div>
      </div>

      <div>
        <span className={styles.subHeader}>Not Going:</span>
        <div
          className={
            hasResponded || isHost
              ? styles.responseListContent
              : `${styles.blur} ${styles.responseListContent}`
          }
        >
          {noGuests.length > 0 ? (
            noGuests.map((user) => <UserListItem key={user.id} user={user} />)
          ) : (
            <p className={`${styles.subHeader} ${styles.centerText}`}>No one yet!</p>
          )}
        </div>
      </div>
    </div>
  );
}
