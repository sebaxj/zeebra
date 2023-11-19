import { Schema } from 'mongoose';

export class ApiResponse {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meta: any;
}

export class GeoJSONPoint {
  public type: 'Point' = 'Point' as const;
  public coordinates: [number, number];
}

export class VerificationCodeEntity {
  public _id: Schema.Types.ObjectId;
  public phoneNumber: string;
  public phoneCountryCode: string;
  public code: string;
  public verified: boolean;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

export class Feature {
  public type: string;
  public properties: {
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
      village: string;
      county: string;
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
    };
  };
  public bbox: number[];
  public geometry: {
    type: string;
    coordinates: number[];
  };
}

export class FeatureCollection {
  public type: 'FeatureCollection';
  public licence: string;
  public features: Feature[];
}

export class Jwt {
  public id: string;
  public username: string;
  public firstName: string;
  public lastName: string;
  public iat: number;
  public exp: number;
}

export * from './users.types';
export * from './posts.types';
export * from './events.types';
