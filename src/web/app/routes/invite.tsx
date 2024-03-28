import { LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';
import styles from '~/styles/invite.module.css';
import { Back, Exit, Search } from '~/icons';
import { useNavigate } from '@remix-run/react';
import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { set } from '~/utils/dom';

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<never> | null> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  return null;
}

export default function Invite(): JSX.Element {
  const navigate = useNavigate();
  const [input, setInput] = useState<string>('');
  const location = useDeferredValue<string>(input);
  const cancelRef = useRef<HTMLDivElement>(null);
  const exitRef = useRef<HTMLDivElement>(null);

  const handleClickDown = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    if (!cancelRef.current) return;
    set(cancelRef.current, {
      opacity: '0.5',
      'user-select': 'none',
    });
  }, []);

  const handleClickUp = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    set(cancelRef.current, {
      opacity: '1',
      'user-select': 'auto',
    });
  }, []);

  useEffect(() => {
    if (input.length > 0 && exitRef.current) {
      set(exitRef.current, {
        display: 'block',
      });
    } else if (exitRef.current) {
      set(exitRef.current, {
        display: 'none',
      });
    }
  }, [input]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Back
          size={24}
          onClick={() => navigate('/map')}
          color="#AAAABB"
          className={styles.backButton}
        />
        <div>INVITE</div>
      </div>
      <div className={styles.searchBarContainer}>
        <div className={styles.searchBar}>
          <Search size={20} color="#7C7C83" />
          <input
            placeholder="Search for a location..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <div ref={exitRef} className={styles.exitBtn} onClick={() => setInput('')}>
            <Exit size={16} color="#7C7C83" />
          </div>
        </div>
        <div
          className={styles.cancelText}
          onMouseDown={handleClickDown}
          onTouchStart={handleClickDown}
          onMouseUp={handleClickUp}
          onTouchEnd={handleClickUp}
          onClick={() => navigate('/map')}
          ref={cancelRef}
        >
          Cancel
        </div>
      </div>
    </div>
  );
}
