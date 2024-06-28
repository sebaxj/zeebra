import { ActionFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { logout } from '~/utils/session.server';

async function loader({ request }: ActionFunctionArgs): Promise<TypedResponse<never>> {
  return logout(request);
}

async function action({ request }: ActionFunctionArgs): Promise<TypedResponse<never>> {
  return logout(request);
}

export { loader, action };
