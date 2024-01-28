import styles from '~/styles/userList.module.css';
import { useMemo } from 'react';
import UserListItem from '~/components/UserListItem';
import type { Event, User } from '~/types';

interface UserListProps {
  responses: Event['getEvent']['responses'];
  inviteUsers: Event['getEvent']['inviteUsers'];
  isHost: boolean;
  userId: string;
}

export default function UserList(props: UserListProps): JSX.Element {
  const { responses, inviteUsers, isHost, userId } = props;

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

  // guests who were invited but have not responded yet
  const undecidedGuests: Partial<User>[] = useMemo(() => {
    return inviteUsers.filter(
      (user: Partial<User>) => !responses.some((response) => response.userId.id === user.id),
    );
  }, [inviteUsers, responses]);

  // host view displays all guests and their RSVP status
  if (isHost) {
    return (
      <div className={styles.responseListContainer}>
        <div>
          <p className={styles.subHeader}>Going:</p>
          <div className={styles.responseListContent}>
            {yesGuests.length > 0 ? (
              yesGuests.map((user) => <UserListItem key={user.id} user={user} />)
            ) : (
              <p className={`${styles.subHeader} ${styles.centerText}`}>No one yet!</p>
            )}
          </div>
        </div>

        <div>
          <p className={styles.subHeader}>Not Going:</p>
          <div className={styles.responseListContent}>
            {noGuests.length > 0 ? (
              noGuests.map((user) => <UserListItem key={user.id} user={user} />)
            ) : (
              <p className={`${styles.subHeader} ${styles.centerText}`}>No one yet!</p>
            )}
          </div>
        </div>

        {undecidedGuests.length > 0 && (
          <div className={`${styles.subHeader} ${styles.centerText}`}>
            and {undecidedGuests.length} others who haven&apos;t responded yet...
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={styles.responseListContainer}>
      <div>
        <p className={styles.subHeader}>Going:</p>
        <div
          className={
            hasResponded
              ? styles.responseListContent
              : `${styles.blur} ${styles.responseListContent}`
          }
        >
          {responses.length > 0 ? (
            responses.map((response) => <UserListItem key={response.id} user={response.userId} />)
          ) : (
            <p className={`${styles.subHeader} ${styles.centerText}`}>No one yet!</p>
          )}
        </div>
        {!hasResponded && <div className={styles.blurOverlay}>RSVP to see who is going</div>}
      </div>
    </div>
  );
}
