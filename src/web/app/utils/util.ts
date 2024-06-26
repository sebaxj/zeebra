import { Event, Feature, Jwt } from '~/types';

/**
 * Debouncing function
 * @param {(...args: string[]) => Promise<void>} callback
 * @param {number} delay
 */
function debounce(
  callback: (...args: string[]) => Promise<void>,
  delay: number,
): (...args: string[]) => void {
  let timeOutId: NodeJS.Timeout;
  return (...args: string[]) => {
    clearTimeout(timeOutId);
    timeOutId = setTimeout(() => {
      callback(...args).catch(() => {});
    }, delay);
  };
}

/**
 * Delete null and undefined values from an object
 */
function deleteNullUndefinedValues<T extends Record<string, any>>(obj: T): T {
  Object.keys(obj).forEach((key: string) => {
    // eslint-disable-next-line
    obj[key as keyof typeof obj] != null ? {} : delete obj[key as keyof typeof obj];
  });
  return obj;
}

/**
 * Get the error message from an error object
 */
function getErrorMessage(err: unknown): string | null {
  if (
    typeof err === 'object' &&
    err !== null &&
    'response' in err &&
    typeof err.response === 'object' &&
    err.response !== null &&
    'errors' in err.response &&
    Array.isArray(err.response.errors) &&
    err.response.errors[0] !== null
  ) {
    const errObj: unknown = err.response.errors.pop();

    if (
      typeof errObj === 'object' &&
      errObj !== null &&
      'message' in errObj &&
      typeof errObj.message === 'string'
    ) {
      return errObj.message;
    }
  }

  return null;
}

/**
 * Format a location display name from a GeoJSON feature
 */
function formatFeatureLocationName(feature: Feature): string {
  let name: string = '';
  if (feature.properties.type === 'administrative') {
    // place is a city, state, or country
    if (feature.properties.namedetails?.name) {
      name += `${feature.properties.namedetails.name}`;
    }
  } else if (feature.properties.namedetails?.name) {
    // place has a distinct name
    name += `${feature.properties.namedetails.name}`;
  } else if (feature.properties.address.house_number) {
    // else, try to return the house number, road, city, and state/country
    name += `${feature.properties.address.house_number}`;
  }

  if (feature.properties.address.road) {
    name += `, ${feature.properties.address.road}`;
  }

  // append city and state/country
  if (feature.properties.address.city) {
    name += `, ${feature.properties.address.city}`;
  } else if (feature.properties.address.town) {
    name += `, ${feature.properties.address.town}`;
  } else if (feature.properties.address.village) {
    name += `, ${feature.properties.address.village}`;
  } else if (feature.properties.address.municipality) {
    name += `, ${feature.properties.address.municipality}`;
  } else if (feature.properties.address.county) {
    name += `, ${feature.properties.address.county}`;
  }
  if (feature.properties.address.country_code === 'us') {
    name += `, ${feature.properties.address.state}`;
  } else if (feature.properties.address.country) {
    name += `, ${feature.properties.address.country}`;
  }

  name = name.trim();
  if (name.endsWith(',')) name = name.slice(0, -1);
  if (name.startsWith(',')) name = name.slice(2);
  return name;
}

/**
 * Utility function to get the bounding box of a location for GeoCoding
 * @param center [longitude, latitude]
 * @returns [[top left corner], [bottom right corner]]
 */
function getBoundingBox(center: [number, number]): [[number, number], [number, number]] {
  const earthRadius = 3963.2; // in miles
  const distance = 50; // in miles
  const latRadian = center[1] * (Math.PI / 180);

  // Calculate the north and south boundaries
  const latDelta = distance / earthRadius;
  const northLat = center[1] + latDelta * (180 / Math.PI);
  const southLat = center[1] - latDelta * (180 / Math.PI);

  // Calculate the east and west boundaries
  const lonDeltaNorth = distance / (earthRadius * Math.cos(latRadian));
  const eastLon = center[0] + lonDeltaNorth * (180 / Math.PI);
  const westLon = center[0] - lonDeltaNorth * (180 / Math.PI);

  return [
    [westLon, northLat], // top left corner
    [eastLon, southLat], // bottom right corner
  ];
}

/**
 * Helper function to format the date and time of the event.
 * @param {string} time - The time of the event in ISO 8601 format.
 * @returns {string} The formatted date and time.
 */
function formatDate(time: string | Date): string {
  const date: Date = typeof time === 'string' ? new Date(time) : time;
  const isToday: boolean = date.toDateString() === new Date().toDateString();
  const options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: 'numeric' };
  const dateString = date.toDateString().split(' ').slice(0, 3).join(' ');
  const localeTime = date.toLocaleTimeString([], options);

  // remove seconds from the time string
  // localeTime = localeTime.slice(0, localeTime.lastIndexOf(':')) + localeTime.slice(-3);

  return `${isToday ? 'Today' : dateString}, ${localeTime}`;
}

/**
 * Format a Event invite one-liner
 */
function formatEventNotification(
  event: Omit<Partial<Event>, 'time'> & { time?: Date | string },
  token?: Jwt,
): string {
  let notification: string = '';

  if (event.public && (token ?? event.hostId?.firstName)) {
    if (token) {
      notification += token.firstName;
    } else if (event.hostId?.firstName) {
      notification += event.hostId.firstName;
    }
  } else {
    notification += 'Someone';
  }

  notification += ` invited you to ${
    event.description ? `${event.description} at ${event.address}` : event.address
  }${event.time ? ` on ${formatDate(event.time)}` : ''}${event.public ? '!' : ' \uD83D\uDC40'}`;

  return notification;
}

export {
  debounce,
  deleteNullUndefinedValues,
  getErrorMessage,
  formatFeatureLocationName,
  getBoundingBox,
  formatDate,
  formatEventNotification,
};
