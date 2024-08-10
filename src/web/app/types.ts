import { JwtHeader } from 'jwt-decode';
import { SVGProps } from 'react';

interface User {
  id: string;
  profilePicture: string;
  firstName: string;
  lastName: string;
}

/**
 * GeoJSON interface
 * @type {string} type
 * @type {[number, number]} coordinates in the form [longitude, latitude]
 */
interface GeoJSON {
  type: string;
  coordinates: number[];
}

interface Event {
  id: string;
  hostId: Partial<User>;
  location: GeoJSON;
  time: Date;
  description: string;
  address: string;
  public: boolean;
  responses: {
    id: string;
    userId: User;
    response: string;
  }[];
}

interface Jwt extends JwtHeader {
  id: string;
  firstName: string;
}

interface Feature {
  type: string;
  properties: {
    place_id: number;
    osm_id: number;
    osm_type: string;
    display_name: string;
    place_rank: number;
    category: string;
    type: string;
    importance: number;
    icon: string;
    address: {
      amenity: string;
      house_number: string;
      road: string;
      village?: string;
      county: string;
      city?: string;
      town?: string;
      municipality?: string;
      state: string;
      'ISO3166-2-lvl4': string;
      postcode: string;
      country: string;
      country_code: string;
    };
    namedetails: {
      name: string;
      'name:en': string;
      alt_name: string;
      old_name: string;
    } | null;
  };
  bbox: number[];
  geometry: {
    type: string;
    coordinates: number[];
  };
}

interface FeatureCollection {
  type: 'FeatureCollection';
  licence: string;
  features: Feature[];
}

interface VerificationCodeResponse {
  id?: string;
  phoneNumber?: string;
  phoneCountryCode?: string;
  firstName?: string;
}

interface IRequestVerificationCode {
  requestVerificationCode: VerificationCodeResponse;
}

interface IUpdateEventRSVP {
  updateEventRSVP: Event;
}

type AtLeastOne<T, Keys extends keyof T = keyof T> = Pick<T, Keys> & Partial<Omit<T, Keys>>;

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

interface ActionError {
  error?: string;
}

export type {
  User,
  Event,
  Jwt,
  Feature,
  FeatureCollection,
  GeoJSON,
  VerificationCodeResponse,
  IRequestVerificationCode,
  AtLeastOne,
  IUpdateEventRSVP,
  IconProps,
  ActionError,
};
