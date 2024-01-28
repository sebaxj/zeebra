import type { User } from '~/routes/map.event.$eventId';
import styles from '~/styles/userListItem.module.css';

interface Props {
  user: User;
}

export default function UserListItem(props: Props): JSX.Element {
  const { user } = props;

  return (
    <div className={styles.container}>
      <div className={styles.leftContent}>
        <span>
          {user.firstName} {user.lastName}
        </span>
        <span className={styles.username}>{user.username}</span>
      </div>
      <img
        className={styles.avatar}
        src={`https://cdn.zeebra.app/profile-pictures/${'02ec60cc-a617-4ca6-840f-4ad3d419dc4d'}-250`}
        alt="avatar"
      />
    </div>
  );
}
