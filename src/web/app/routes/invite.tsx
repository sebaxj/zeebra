import { LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<never> | null> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  return null;
}

export default function Invite(): JSX.Element {
  return <div>Invite</div>;
}
