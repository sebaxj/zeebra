import { User } from '~/types';
import Avatar from './Avatar';

interface IProps {
  user: User;
}

export default function UserListItem(props: IProps): JSX.Element {
  const { user } = props;

  return (
    <div className="flex flex-row items-center gap-2 mb-4">
      <Avatar firstName={user.firstName} lastName={user.lastName} />
      <span>
        {user.firstName} {user.lastName}
      </span>
    </div>
  );
}
