import { LoaderFunctionArgs, TypedResponse, json, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';
import styles from '~/styles/invite.module.css';
import { AddInverted, Back, Exit, Location, Search } from '~/icons';
import { useLoaderData, useNavigate } from '@remix-run/react';
import { MemoExoticComponent, memo, useCallback, useEffect, useRef, useState } from 'react';
import { set } from '~/utils/dom';
import LocationList from '~/components/LocationList';
import { debounce } from '~/utils/util';
import { Event, Jwt } from '~/types';
import Notification from '~/components/Notification';
import { jwtDecode } from 'jwt-decode';
import { useMediaQuery } from '~/utils/hooks';
import Dialog from '~/components/Dialog';
import Picker, { PickerValue } from 'react-mobile-picker';

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<{ token: Jwt }>> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  return json({ token: jwtDecode<Jwt>(token) });
}

function formatDate(date: Date): string {
  const isToday = date.toDateString() === new Date().toDateString();
  const [dateString, localeTime] = [
    date.toDateString().split(' ').slice(0, 3).join(' '),
    date.toLocaleTimeString(),
  ];

  return `${isToday ? 'Today' : dateString}, ${localeTime}`;
}

function pickerItem(value: string, key: number): JSX.Element {
  return (
    <Picker.Item key={key} value={value}>
      <div>{value}</div>
    </Picker.Item>
  );
}

function getPickerDates(): JSX.Element[] {
  const dates: JSX.Element[] = [pickerItem('Today', 0), pickerItem('Tomorrow', 1)];
  const date = new Date();
  const now = date.getDate();

  for (let i = 2; i < 19; i++) {
    date.setDate(now + i);
    dates.push(pickerItem(date.toDateString().split(' ').slice(0, 3).join(' '), i));
  }

  return dates;
}

function getPickerTimes(): [JSX.Element[], JSX.Element[], JSX.Element[]] {
  const currentTime = new Date();
  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();
  const pickerTimes: ReturnType<typeof getPickerTimes> = [[], [], []];

  for (let i = currentHour; i < 11; i++) {
    pickerTimes[0].push(pickerItem(String((i % 12) + 1), i));
  }

  for (let i = currentMinute; i < 59; i++) {
    pickerTimes[1].push(pickerItem(String(i), i));
  }

  pickerTimes[2] = [pickerItem('AM', 0), pickerItem('PM', 1)];
  if (currentHour >= 12) {
    pickerTimes[2].reverse();
  }

  return pickerTimes;
}

export default function Invite(): JSX.Element {
  const { token } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [input, setInput] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [event, setEvent] = useState<Partial<Event>>({ public: true });
  const [timeOpen, setTimeOpen] = useState<boolean>(false);
  const cancelRef = useRef<HTMLDivElement>(null);
  const exitRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const publicVisibilityRef = useRef<HTMLDivElement>(null);
  const anonymousVisibilityRef = useRef<HTMLDivElement>(null);
  const pickerTimes = memo(() => {getPickerTimes()}, []);
  const [pickerValue, setPickerValue] = useState<PickerValue>({ date: 'Today', time0: pickerTimes[0][0].key, time1: pickerTimes[1][1].key, time2: pickerTimes[2][0].key });

  const handlePickerChange = useCallback((newValue: PickerValue, key: string) => {
    setPickerValue(newValue);
    setEvent((prev) => ({ ...prev, time: new Date(newValue.date) }));
  }, []);

  const handleClickDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!cancelRef.current) return;
    set(cancelRef.current, {
      opacity: '0.5',
      'user-select': 'none',
    });
  }, []);

  const handleClickUp = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    set(cancelRef.current, {
      opacity: '1',
      'user-select': 'auto',
    });
  }, []);

  // debounce location autocomplete handler
  const handleAutocomplete = useCallback(
    debounce(async (searchString): Promise<void> => {
      setLocation(searchString);
    }, 600),
    [],
  );

  // focus on input when component mounts
  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  // show exit button if input is not empty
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

  // set input value to event address once a location is selected
  useEffect(() => {
    if (event.address) {
      setInput(event.address);
      setLocation('');
    }
  }, [event.address]);

  // manage visibility segment styles
  useEffect(() => {
    switch (event.public) {
      case true:
        set(anonymousVisibilityRef.current, { 'background-color': 'transparent' });
        set(publicVisibilityRef.current, { 'background-color': '#F8F8FF' });
        break;
      case false:
        set(publicVisibilityRef.current, { 'background-color': 'transparent' });
        set(anonymousVisibilityRef.current, { 'background-color': '#F8F8FF' });
        break;
      default:
    }
  }, [event.public]);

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
            id="location-search"
            placeholder="Search for a location..."
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              handleAutocomplete(e.target.value);
            }}
            ref={inputRef}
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
      <LocationList location={location} onSelect={setEvent} />
      {event.address && (
        <>
          <div className={styles.eventLocation}>
            <Location size={24} color="#7A7A7A" />
            {event.address}
          </div>
          <div className={styles.visibilityContainer}>
            <div
              ref={publicVisibilityRef}
              onClick={() => {
                setEvent((prev) => ({ ...prev, public: true }));
              }}
              className={styles.visibilitySegment}
              style={{ backgroundColor: '#F8F8FF' }}
            >
              Public
            </div>
            <div
              ref={anonymousVisibilityRef}
              onClick={() => {
                setEvent((prev) => ({ ...prev, public: false }));
              }}
              className={styles.visibilitySegment}
            >
              Anonymous
            </div>
          </div>
          <div className={styles.subHeaderText} onClick={() => setTimeOpen(true)}>
            <AddInverted size={16} color="#909090" />
            Add Time
          </div>
          <div className={styles.subHeaderText}>Preview:</div>
          <Notification
            message={`${event.public ? token.firstName : 'Someone'} invited you to ${
              event.description ? `${event.description} at ${event.address}` : event.address
            }${event.time ? ` on ${formatDate(event.time)}` : ''}${
              event.public ? '!' : ' \uD83D\uDC40'
            }`}
          />
        </>
      )}
      <Dialog className={styles.dialog} open={timeOpen} onClose={() => setTimeOpen(false)}>
        <h3>Set Date and Time</h3>
        <Picker value={pickerValue} onChange={handlePickerChange} wheelMode="natural">
          <Picker.Column name="date">{getPickerDates()}</Picker.Column>
          {getPickerTimes().map((times: JSX.Element[], index: number) => (
            <Picker.Column key={index} name={`time${index}`}>
              {times}
            </Picker.Column>
          ))}
        </Picker>
      </Dialog>
    </div>
  );
}
