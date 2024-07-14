import {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  TypedResponse,
  json,
  redirect,
} from '@remix-run/node';
import { flashError, getFlashError, getToken } from '~/utils/session.server';
import styles from '~/styles/invite.module.css';
import { AddInverted, Back, Exit, Location, Search } from '~/icons';
import { Form, useLoaderData, useLocation, useNavigate } from '@remix-run/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { preventSubmit, set } from '~/utils/dom';
import LocationList from '~/components/LocationList';
import {
  debounce,
  deleteNullUndefinedValues,
  formatDate,
  formatEventNotification,
  formatFeatureLocationName,
  getBoundingBox,
  getErrorMessage,
} from '~/utils/util';
import { Event, Jwt, GeoJSON } from '~/types';
import Notification from '~/components/Notification';
import { jwtDecode } from 'jwt-decode';
import Dialog from '~/components/Dialog';
import Picker, { PickerValue } from 'react-mobile-picker';
import Button from '~/components/Button';
import { gql, request as gRequest } from 'graphql-request';
import { useGetFeaturesFromCoords } from '~/utils/hooks';

interface IUserLocation {
  location: {
    latitude: string;
    longitude: string;
  };
}

function isUserLocation(state: unknown): state is IUserLocation {
  if (
    state &&
    typeof state === 'object' &&
    'location' in state &&
    state.location &&
    typeof state.location === 'object' &&
    'latitude' in state.location &&
    'longitude' in state.location &&
    state.location.latitude &&
    typeof state.location.latitude === 'number' &&
    state.location.longitude &&
    typeof state.location.longitude === 'number'
  ) {
    return true;
  }

  return false;
}

/**
 * Returns user location in the format [longitude, latitude] or undefined
 */
function getUserLocation(state: unknown): [number, number] | undefined {
  if (isUserLocation(state)) {
    return [Number(state.location.longitude), Number(state.location.latitude)];
  }

  return undefined;
}

/**
 * Picker.Item component.
 */
function PickerItem({ value }: { value: string }): JSX.Element {
  return (
    <Picker.Item key={value} value={value}>
      <div>{value}</div>
    </Picker.Item>
  );
}

/**
 * Generate Picker dates array from "Today" through 3 weeks.
 */
function getPickerDates(): string[] {
  const dates: ReturnType<typeof getPickerDates> = ['Today', 'Tomorrow'];
  const date = new Date();

  // hack: the only reliable day to increment the date is by 1
  // set date to tomorrow
  date.setDate(date.getDate() + 1);

  for (let i = 0; i < 30; i++) {
    date.setDate(date.getDate() + 1);
    dates.push(date.toDateString().split(' ').slice(0, 3).join(' '));
  }

  return dates;
}

/**
 * Generate Picker times from a starting date.
 * The generated hours and minutes will start at the hour and minute of the current date
 * and extend through 12 and 59, respectively.
 *
    pickerTimes[1].push(i < 10 ? `0${i}` : String(i));
 * The first index of the returned array contains the array of hours.
 * The second index of the returned array contains the array of minutes.
 * The last index of the returned array contains "AM" and "PM" if the starting hour is before 12, otherwise only "PM"
 */
function getPickerTimes(date: Date): [string[], string[], string[]] {
  const currentHour: number = date.getHours();
  const pickerTimes: ReturnType<typeof getPickerTimes> = [[], [], []];

  for (let i = currentHour; i < 24; i++) {
    pickerTimes[0].push(String(i % 12 || 12));
  }

  for (let i = 0; i < 60; i++) {
    pickerTimes[1].push(String(i).padStart(2, '0'));
  }

  pickerTimes[2] = currentHour < 12 ? ['AM', 'PM'] : ['PM'];

  return pickerTimes;
}

/**
 * Create a Date object from a string with the format "Day Month Date MM:HH AM/PM"
 */
function createDate(str: string): Date {
  const initialDate: Date = new Date();

  // initialize the date assuming the year is the current year
  const date = new Date(`${str} ${initialDate.getFullYear()}`);

  // calculate the difference in days between the current date and the given date
  const diffDays = Math.round((date.getDate() - initialDate.getDate()) / (1000 * 60 * 60 * 24));

  // if the difference is negative, it means the given date is in the next year
  if (diffDays < 0) {
    date.setFullYear(date.getFullYear() + 1);
  }

  return date;
}

async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<{ token: Jwt; error: string | undefined }>> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  const error: TypedResponse<{ error: string | undefined }> = await getFlashError(request);
  const errorJson = await error.json();

  return json({ token: jwtDecode<Jwt>(token), error: errorJson.error }, { headers: error.headers });
}

export default function Invite(): JSX.Element {
  const { token, error: actionError } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const remixLocation = useLocation();
  const [error, setError] = useState<string | undefined>();
  const [locationInput, setLocationInput] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [event, setEvent] = useState<Partial<Event>>({ public: true });
  const [timeOpen, setTimeOpen] = useState<boolean>(false);
  const [date, setDate] = useState<Date>(new Date()); // selected day, month, and year
  const cancelRef = useRef<HTMLDivElement>(null);
  const exitRef = useRef<HTMLDivElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);
  const publicVisibilityRef = useRef<HTMLDivElement>(null);
  const anonymousVisibilityRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLInputElement>(null);

  /**
   * Get features from the users coordinates
   */
  const [getFeaturesFromCoords, { features }] = useGetFeaturesFromCoords();

  /**
   * Generate the picker times from a starting date.
   */
  const pickerTimes: ReturnType<typeof getPickerTimes> = useMemo(
    () => getPickerTimes(date),
    [date],
  );

  /**
   * Generate the picker dates from "Today" through 4 weeks.
   */
  const pickerDates: ReturnType<typeof getPickerDates> = useMemo(getPickerDates, []);

  /**
   * The date picker value state.
   */
  const [pickerValue, setPickerValue] = useState<PickerValue>({
    date: pickerDates[0],
    time0: pickerTimes[0][0],
    time1: pickerTimes[1][0],
    time2: pickerTimes[2][0],
  });

  /**
   * Try to reverse geocode the location state from the map and set the address.
   * If we can get the features from the coordinates, set the address to the first feature.
   */
  useEffect(() => {
    if (features.length > 0) {
      setEvent((prev) => ({
        ...prev,
        location: {
          type: 'Point',
          coordinates: [features[0].geometry.coordinates[0], features[0].geometry.coordinates[1]],
        },
        address: formatFeatureLocationName(features[0]),
      }));
    } else if (isUserLocation(remixLocation.state)) {
      const latitude: number = Number(remixLocation.state.location.latitude);
      const longitude: number = Number(remixLocation.state.location.longitude);
      const controller: AbortController = new AbortController();
      getFeaturesFromCoords(latitude, longitude, controller, getBoundingBox([longitude, latitude]));
      return () => controller.abort();
    }
  }, [remixLocation.state, features]);

  /**
   * If an error occurs, set the error state to the error message.
   */
  useEffect(() => {
    if (actionError) setError(actionError);
  }, [actionError]);

  /**
   * When the picker value is changed, save the new value. If the date has changed, recalculate
   * the allowed times for that date.
   */
  const handlePickerChange = useCallback((newValue: PickerValue, key: string) => {
    if (key !== 'date') {
      setPickerValue(newValue);
      return;
    }

    if (newValue.date === 'Today') {
      setDate(new Date());
      setPickerValue({
        date: newValue.date,
        time0: pickerTimes[0][0],
        time1: pickerTimes[1][0],
        time2: pickerTimes[2][0],
      });
      return;
    }
    if (newValue.date === 'Tomorrow') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      setDate(tomorrow);
    } else {
      setDate(createDate(newValue.date));
    }

    setPickerValue((prev) => ({
      ...prev,
      date: newValue.date,
    }));
  }, []);

  /**
   * When a new event time is selected, parse the picker columns into a date object
   * to save as the event time and close the dialog.
   */
  const handleSavePickerTime = useCallback(() => {
    const time: Date = date;
    let hours: number = Number(pickerValue.time0);
    if (pickerValue.time2 === 'PM' && hours < 12) {
      hours += 12;
    } else if (pickerValue.time2 === 'AM' && hours === 12) {
      hours = 0;
    }
    time.setHours(hours);
    time.setMinutes(Number(pickerValue.time1));

    // update the event time
    setEvent((prev) => ({
      ...prev,
      time,
    }));

    // close the dialog
    setTimeOpen(false);
  }, [pickerValue.date, pickerValue.time0, pickerValue.time1, pickerValue.time2, date]);

  /**
   * Create a "pressed" effect on the "Cancel" text when clicked.
   */
  const handleClickDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!cancelRef.current) return;
    set(cancelRef.current, {
      opacity: '0.5',
    });
  }, []);

  /**
   * Create a "pressed" effect on the "Cancel" text when released.
   */
  const handleClickUp = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    set(cancelRef.current, {
      opacity: '1',
    });
  }, []);

  /**
   * When the Description input loses focus or is submitted, hide the input if it is empty.
   */
  const handleDescriptionEnter = useCallback(() => {
    if (!event.description) {
      set(descriptionRef.current, { display: 'none' });
    }
  }, [event.description]);

  // debounce location autocomplete handler
  const handleAutocomplete = useCallback(
    debounce(async (searchString): Promise<void> => {
      setLocation(searchString);
    }, 600),
    [],
  );

  // focus on input when component mounts
  useEffect(() => {
    if (locationInputRef.current) locationInputRef.current.focus();
  }, []);

  // show exit button if input is not empty
  useEffect(() => {
    if (locationInput.length > 0 && exitRef.current) {
      set(exitRef.current, {
        display: 'block',
      });
    } else if (exitRef.current) {
      set(exitRef.current, {
        display: 'none',
      });
    }
  }, [locationInput]);

  // set input value to event address once a location is selected
  useEffect(() => {
    if (event.address) {
      setLocationInput(event.address);
      setLocation('');
    }
  }, [event.address]);

  // manage Public/Anonymous visibility segment styles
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
    <Form className="flex flex-col px-4" method="post">
      <div className="flex flex-row items-center justify-center tracking-wide text-base my-4 mb-6 font-space-grotesk-bold">
        <Back size={24} onClick={() => navigate('/')} color="#AAAABB" className="absolute left-4" />
        <div>INVITE</div>
      </div>
      <div className="flex flex-row justify-center items-center gap-2">
        <div className="flex flex-grow flex-row relative items-center border-radius rounded-xl px-2 gap-1 bg-gray-3">
          <Search size={20} color="#7C7C83" />
          <input
            name="address"
            id="location-search"
            placeholder="Search for a location..."
            value={locationInput}
            onChange={(e) => {
              setLocationInput(e.target.value);
              handleAutocomplete(e.target.value);
            }}
            ref={locationInputRef}
          />
          <div ref={exitRef} className={styles.exitBtn} onClick={() => setLocationInput('')}>
            <Exit size={16} color="#7C7C83" />
          </div>
        </div>
        <div
          className={styles.cancelText}
          onMouseDown={handleClickDown}
          onTouchStart={handleClickDown}
          onMouseUp={handleClickUp}
          onTouchEnd={handleClickUp}
          onClick={() => navigate('/')}
          ref={cancelRef}
        >
          Cancel
        </div>
      </div>
      <LocationList
        location={location}
        onSelect={setEvent}
        userLocation={getUserLocation(remixLocation.state)}
      />
      {event.address && (
        <>
          <input type="hidden" name="public" value={Number(event.public)} />
          <input type="hidden" name="location" value={JSON.stringify(event.location)} />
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
          <div className={styles.subHeaderText}>Preview:</div>
          <Notification message={formatEventNotification(event, token)} />
          {event.time ? (
            <div className={styles.subHeaderText}>
              Time: {formatDate(event.time)}
              <Exit
                size={16}
                color="#909090"
                onClick={() => setEvent((prev) => ({ ...prev, time: undefined }))}
              />
              <input type="hidden" name="time" value={event.time.toString()} />
            </div>
          ) : (
            <div className={styles.subHeaderText} onClick={() => setTimeOpen(true)}>
              <AddInverted size={16} color="#909090" />
              Add Time
            </div>
          )}
          {event.description ? (
            <div
              className={styles.subHeaderText}
              style={{ flexDirection: 'column', alignItems: 'flex-start' }}
            >
              Description:
            </div>
          ) : (
            <div
              className={styles.subHeaderText}
              onClick={() => {
                set(descriptionRef.current, { display: 'block' });
                descriptionRef.current?.focus();
              }}
            >
              <AddInverted size={16} color="#909090" />
              Add Description
            </div>
          )}
          <input
            name="description"
            ref={descriptionRef}
            type="text"
            maxLength={40}
            placeholder="Add Description"
            value={event.description ?? ''}
            onChange={(e) => setEvent((prev) => ({ ...prev, description: e.target.value }))}
            style={{ display: 'none' }}
            onBlur={handleDescriptionEnter}
            onSubmit={handleDescriptionEnter}
            onKeyDown={preventSubmit}
          />
          {event.description && (
            <div className={styles.subHeaderText}>
              {40 - event.description.length} characters remaining
            </div>
          )}
          <div
            className={styles.subHeaderText}
            style={{
              textAlign: 'center',
              flexGrow: 1,
            }}
          >
            After creating the event, an shareable link will be generated to invite friends
          </div>
        </>
      )}
      <Dialog
        className={styles.dialog}
        open={error !== undefined}
        onClose={() => setError(undefined)}
      >
        <div className={styles.error}>{error}</div>
      </Dialog>
      <Dialog
        className={styles.dialog}
        style={{ width: '95%' }}
        open={timeOpen}
        onClose={() => setTimeOpen(false)}
      >
        <h3 style={{ textAlign: 'center' }}>Set Date and Time</h3>
        <Picker value={pickerValue} onChange={handlePickerChange} wheelMode="natural">
          <Picker.Column name="date">
            {pickerDates.map((d: string, index: number) => (
              <PickerItem value={d} key={index} />
            ))}
          </Picker.Column>
          {pickerTimes.map((times: string[], matrixIndex: number) => (
            <Picker.Column key={times[matrixIndex] + matrixIndex} name={`time${matrixIndex}`}>
              {times.map((time: string, index: number) => (
                <PickerItem value={time} key={index} />
              ))}
            </Picker.Column>
          ))}
        </Picker>
        <Button type="button" onClick={handleSavePickerTime}>
          Select
        </Button>
      </Dialog>
      {event.address && (
        <div className={styles.submitBtn}>
          <div>
            <Button type="submit">SEND &apos;EM</Button>
          </div>
        </div>
      )}
    </Form>
  );
}

interface EventForm extends Record<string, unknown> {
  location?: GeoJSON;
  time?: FormDataEntryValue | null;
  description?: FormDataEntryValue | null;
  address?: FormDataEntryValue | null;
  public?: boolean;
}
interface CreateEvent {
  createEvent: {
    id: string;
  };
}

async function action({ request }: ActionFunctionArgs): Promise<TypedResponse<never>> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  const formData = await request.formData();
  let event: EventForm = {
    time: formData.get('time'),
    description: formData.get('description'),
    address: formData.get('address'),
    // eslint-disable-next-line no-unneeded-ternary
    public: formData.get('public') === '1' ? true : false,
  };

  // format location
  const location: string | undefined = formData.get('location')?.toString();
  if (location) {
    event.location = JSON.parse(location) as GeoJSON;
  }

  // if description is empty, remove it
  if (event.description?.toString().length === 0) {
    delete event.description;
  }

  event = deleteNullUndefinedValues<typeof event>(event);

  // send graphql mutation
  try {
    const mutation: string = gql`
      mutation CreateEvent(
        $location: GeoJSONInput!
        $time: DateTime
        $description: String
        $address: String!
        $public: Boolean!
      ) {
        createEvent(
          data: {
            location: $location
            time: $time
            description: $description
            address: $address
            public: $public
          }
        ) {
          id
        }
      }
    `;
    const response: CreateEvent = await gRequest<CreateEvent>(
      `${process.env.API_URL}/graphql`,
      mutation,
      event,
      { Authorization: `Bearer ${token}` },
    );
    return redirect(`/event/${response.createEvent.id}`);
  } catch (err: unknown) {
    return await flashError(request, getErrorMessage(err) ?? 'An unknown error occured', '/invite');
  }
}

export { loader, action };
