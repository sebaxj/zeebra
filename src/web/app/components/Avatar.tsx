interface IProps {
  firstName?: string;
  lastName?: string;
}

export default function Avatar(props: IProps): JSX.Element {
  const { firstName, lastName } = props;
  const initials: string = `${firstName?.[0] ?? 'Z'}${lastName?.[0] ?? 'Z'}`.toUpperCase();

  return (
    <div className="flex items-center justify-center h-12 w-12 rounded-full bg-avatar-gradient text-white text-lg font-bold">
      {initials}
    </div>
  );
}
