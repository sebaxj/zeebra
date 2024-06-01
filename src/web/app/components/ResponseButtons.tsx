import { useFetcher } from '@remix-run/react';
import styles from '~/styles/responseButtons.module.css';
import { useEffect, useMemo, useState } from 'react';
import { Exit } from '~/icons';
import type { Event } from '~/types';

interface ResponseButtonsProps {
  responses: Event['responses'];
  userId?: string;
  eventId: string;
}

/**
 * Helper function to format the response text for the RSVP button depending on the user's response.
 * @param {string} response - The user's response to the event.
 * @returns {string} The formatted response text.
 */
function formatResponseText(
  responseText: 'yes' | 'no' | 'none',
  formData: FormData | undefined,
): string {
  if (formData) {
    if (formData.get('yes')) return '\uD83D\uDC4D';
    if (formData.get('no')) return '\uD83D\uDC4D';
  }
  if (responseText === 'yes') return '\uD83D\uDC4D';
  if (responseText === 'no') return '\uD83D\uDC4E';
  return 'RSVP';
}

export default function ResponseButtons({
  responses,
  userId,
  eventId,
}: ResponseButtonsProps): JSX.Element {
  const [choicesOpen, setChoicesOpen] = useState<boolean>(false);
  const [scrollOffset, setScrollOffset] = useState<number>(1);
  const fetcher = useFetcher();
  const response: 'yes' | 'no' | 'none' = useMemo(() => {
    const userResponse = responses.find((r) => r.userId.id === userId);
    if (userResponse?.response === 'yes') return 'yes';
    if (userResponse?.response === 'no') return 'no';
    return 'none';
  }, [responses, userId]);
  const text: string = useMemo(
    () => formatResponseText(response, fetcher.formData),
    [response, fetcher.formData],
  );

  // close the response choices if the user has responded
  useEffect(() => {
    if (fetcher.state === 'submitting' || fetcher.state === 'loading') {
      setChoicesOpen(false);
    }
  }, [fetcher.state]);

  useEffect(() => {
    // callback function to handle the scroll event in the map outlet container
    const handleScroll = (event: unknown): void => {
      // we want to scale the scroll distance between 0 and 30. At 0, the buttons are fully visible and
      // at 30, the buttons are fully hidden
      if (!event || typeof event !== 'object' || !('target' in event)) return;
      const newScrollOffset: number = (event.target as HTMLElement | undefined)?.scrollTop ?? 0;
      if (newScrollOffset >= 30) {
        return setScrollOffset(0);
      }
      if (newScrollOffset <= 0) {
        return setScrollOffset(1);
      }
      setScrollOffset(1 - newScrollOffset / 30);
    };

    document.querySelector('#map-outlet-wrapper')?.addEventListener('scroll', handleScroll);

    return () => {
      document.querySelector('#map-outlet-wrapper')?.removeEventListener('scroll', handleScroll);
    };
  }, []);

  if (choicesOpen) {
    // display the yes and no options
    return (
      <fetcher.Form method="post">
        <div className={styles.rsvpButtonContainer}>
          <button
            style={{ transform: `scale(${scrollOffset})` }}
            type="submit"
            name="no"
            value="no"
            className={styles.rsvpButton}
          >
            NO {'\uD83D\uDC4E'}
          </button>
          <div
            style={{ transform: `scale(${scrollOffset})` }}
            onClick={() => setChoicesOpen(false)}
            className={styles.exitButton}
          >
            <Exit size={24} color="#AAAABB" />
          </div>
          <button
            style={{ transform: `scale(${scrollOffset})` }}
            type="submit"
            name="yes"
            value="yes"
            className={styles.rsvpButton}
          >
            YES {'\uD83D\uDC4D'}
          </button>
        </div>
        <input type="hidden" name="eventId" value={eventId} />
      </fetcher.Form>
    );
  }

  // show current RSVP status or 'RSVP' if none
  return (
    <div style={{ transform: `scale(${scrollOffset})` }} className={styles.rsvpButtonContainer}>
      <button onClick={() => setChoicesOpen(true)} className={styles.rsvpButton}>
        {text}
      </button>
    </div>
  );
}
