import { Schema } from 'mongoose';
import { Optional } from './annotations';

/**
 * User entity object from Mongoose driver.
 */
export class UserEntity {
  public id: Schema.Types.ObjectId;
  public profilePicture: string;
  public username: string;
  public password: string;
  public firstName: string;
  public lastName: string;
  public private: boolean;
  public verified: boolean;
  public phoneCountryCode: string;
  public phoneNumber: string;
  public onesignalId: string;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * Reported User entity object from Mongoose driver.
 */
export class ReportedUserEntity {
  public _id: Schema.Types.ObjectId;
  public userId: Schema.Types.ObjectId;
  public reportedById: Schema.Types.ObjectId;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * User Relationship entity object from Mongoose driver.
 */
export class UserRelationshipEntity {
  public _id: Schema.Types.ObjectId;
  public primaryUserId: Schema.Types.ObjectId;
  public secondaryUserId: Schema.Types.ObjectId;
  public pending: boolean;
  public following: boolean;
  public blocked: boolean;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     RestrictedUserResponseDto:
 *       type: object
 *       required:
 *         - id
 *         - username
 *         - firstName
 *         - lastName
 *         - profilePicture
 *         - private
 *         - verified
 *       properties:
 *         _id:
 *           type: string
 *           description: The MongoDB ID of the user
 *         username:
 *           type: string
 *           description: Username of the user
 *         firstName:
 *           type: string
 *           description: First name of the user
 *         lastName:
 *           type: string
 *           description: Last name of the user
 *         profilePicture:
 *           type: string
 *           description: The S3 key of the profile picture
 *         private:
 *           type: boolean
 *           description: Whether the user is private
 *         verified:
 *           type: boolean
 *           description: Whether the user is verified
 *       example:
 *         _id: 63e053919952420d0bfb7571
 *         username: johndoe
 *         firstName: John
 *         lastName: Doe
 *         profilePicture: default
 *         private: false
 *         verified: false
 */
export class RestrictedUserResponseDto
  implements
    NonNullable<
      Omit<
        UserEntity,
        | 'password'
        | 'createdAt'
        | 'updatedAt'
        | '__v'
        | 'onesignalId'
        | 'phoneCountryCode'
        | 'phoneNumber'
      >
    >
{
  public id: Schema.Types.ObjectId;
  public profilePicture: string;
  public username: string;
  public firstName: string;
  public lastName: string;
  public private: boolean;
  public verified: boolean;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     UserResponseDto:
 *       type: object
 *       required:
 *         - username
 *         - firstName
 *         - lastName
 *         - phoneCountryCode
 *         - phoneNumber
 *       properties:
 *         _id:
 *           type: string
 *           description: The MongoDB ID of the user
 *         username:
 *           type: string
 *           description: Username of the user
 *         firstName:
 *           type: string
 *           description: First name of the user
 *         lastName:
 *           type: string
 *           description: Last name of the user
 *         profilePicture:
 *           type: string
 *           description: The S3 key of the profile picture
 *         onesignalId:
 *           type: string
 *           description: The OneSignal Player ID of the user
 *         phoneCountryCode:
 *           type: string
 *           description: The phone country code of the user
 *         phoneNumber:
 *           type: string
 *           description: The phone number of the user
 *         private:
 *           type: boolean
 *           description: Whether the user is private
 *         verified:
 *           type: boolean
 *           description: Whether the user is verified
 *       example:
 *         _id: 63e053919952420d0bfb7571
 *         username: johndoe
 *         firstName: John
 *         lastName: Doe
 *         profilePicture: default
 *         onesignalId: 63e053919952420d0bfb7571
 *         phoneCountryCode: "+1"
 *         phoneNumber: "1234567890"
 *         private: false
 *         verified: false
 */
export class UserResponseDto extends RestrictedUserResponseDto {
  public onesignalId: string;
  public phoneCountryCode: string;
  public phoneNumber: string;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     PhoneVerificationRequestDto:
 *       type: object
 *       required:
 *         - phoneCountryCode
 *         - phoneNumber
 *       properties:
 *         phoneCountryCode:
 *           type: string
 *           description: Phone country code
 *         phoneNumber:
 *           type: string
 *           description: Phone number
 *       example:
 *         phoneCountryCode: "+1"
 *         phoneNumber: "1234567890"
 */
export class PhoneVerificationRequestDto {
  public phoneCountryCode: string = '';
  public phoneNumber: string = '';

  @Optional()
  public verified?: boolean = undefined;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     CodeVerificationRequestDto:
 *       type: object
 *       required:
 *         - phoneCountryCode
 *         - phoneNumber
 *       properties:
 *         phoneCountryCode:
 *           type: string
 *           description: Phone country code
 *         phoneNumber:
 *           type: string
 *           description: Phone number
 *         code:
 *           type: string
 *           description: Verification code
 *         verified:
 *           type: boolean
 *           description: Whether phone number has been verified
 *       example:
 *         phoneCountryCode: "+1"
 *         phoneNumber: "1234567890"
 *         code: "123456"
 */
export class CodeVerificationRequestDto extends PhoneVerificationRequestDto {
  public code: string = '';
}

/**
 * @swagger
 * components:
 *   schemas:
 *     PasswordResetRequestDto:
 *       type: object
 *       required:
 *         - phoneCountryCode
 *         - phoneNumber
 *         - code
 *         - password
 *       properties:
 *         phoneCountryCode:
 *           type: string
 *           description: Phone country code
 *         phoneNumber:
 *           type: string
 *           description: Phone number
 *         code:
 *           type: string
 *           description: Verification code
 *         verified:
 *           type: boolean
 *           description: Whether phone number has been verified
 *         password:
 *           type: string
 *           description: New password
 *       example:
 *         phoneCountryCode: "+1"
 *         phoneNumber: "1234567890"
 *         code: "123456"
 *         password: "password"
 */
export class PasswordResetRequestDto extends CodeVerificationRequestDto {
  public password: string = '';
}

/**
 * @swagger
 * components:
 *   schemas:
 *     CreateNewUserRequestDto:
 *       type: object
 *       required:
 *         - username
 *         - password
 *         - firstName
 *         - lastName
 *         - phoneCountryCode
 *         - phoneNumber
 *       properties:
 *         username:
 *           type: string
 *           description: Username of the user
 *         password:
 *           type: string
 *           description: User password
 *         firstName:
 *           type: string
 *           description: First name of the user
 *         lastName:
 *           type: string
 *           description: Last name of the user
 *         phoneCountryCode:
 *           type: string
 *           description: The phone country code of the user
 *         phoneNumber:
 *           type: string
 *           description: The phone number of the user
 *       example:
 *         username: johndoe
 *         password: 1234abcD!
 *         firstName: John
 *         lastName: Doe
 *         phoneCountryCode: "+1"
 *         phoneNumber: "1234567890"
 */
export class CreateNewUserRequestDto {
  public username: string = '';
  public password: string = '';
  public firstName: string = '';
  public lastName: string = '';
  public phoneCountryCode: string = '';
  public phoneNumber: string = '';
}

/**
 * @swagger
 * components:
 *   schemas:
 *     LoginUserRequestDto:
 *       type: object
 *       required:
 *         - username
 *         - password
 *       properties:
 *         username:
 *           type: string
 *           description: Username of the user
 *         password:
 *           type: string
 *           description: User password
 *         phoneCountryCode:
 *           type: string
 *           description: User phone country code
 *         phoneNumber:
 *           type: string
 *           description: User phone number
 *       example:
 *         username: johndoe
 *         password: 1234abcD!
 */
export class LoginUserRequestDto {
  public username: string = '';
  public password: string = '';

  @Optional()
  public phoneCountryCode?: string = undefined;

  @Optional()
  public phoneNumber?: string = undefined;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     UpdateUserRequestDto:
 *       type: object
 *       required:
 *       properties:
 *         username:
 *           type: string
 *           description: user new username
 *         password:
 *           type: string
 *           description: User new password
 *         oldPassword:
 *           type: string
 *           description: User original password
 *         firstName:
 *           type: string
 *           description: User new first name
 *         lastName:
 *           type: string
 *           description: User new last name
 *         phoneCountryCode:
 *           type: string
 *           description: User new phone country code
 *         phoneNumber:
 *           type: string
 *           description: User new phone number
 *       example:
 *         username: johndoe
 *         firstName: Jake
 */
export class UpdateUserRequestDto {
  @Optional()
  public username?: string = undefined;

  @Optional()
  public password?: string = undefined;

  @Optional()
  public oldPassword?: string = undefined;

  @Optional()
  public firstName?: string = undefined;

  @Optional()
  public lastName?: string = undefined;

  @Optional()
  public private?: boolean = undefined;

  @Optional()
  public phoneCountryCode?: string = undefined;

  @Optional()
  public phoneNumber?: string = undefined;

  @Optional()
  public onesignalId?: string = undefined;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     UserRelationshipResponseDomain:
 *       type: object
 *       required:
 *         - primaryUserId
 *         - secondaryUserId
 *         - pending
 *         - following
 *         - blocked
 *       properties:
 *         primaryUserId:
 *           type: string
 *           description: Requesting user id
 *         secondaryUserId:
 *           type: string
 *           description: Requested user id
 *         pending:
 *           type: boolean
 *           description: Whether the relationship is pending
 *         following:
 *           type: boolean
 *           description: Whether the requesting user successfully followed the requested user
 *         blocked:
 *           type: boolean
 *           description: Whether the requesting user blocked the requested user
 *       example:
 *         primaryUserId: 63e053919952420d0bfb7571
 *         secondaryUserId: 63e053919952420d0bfb7571
 *         pending: false
 *         following: true
 *         blocked: false
 */
export class UserRelationshipResponseDto {
  public primaryUserId: string;
  public secondaryUserId: string;
  public pending: boolean;
  public following: boolean;
  public blocked: boolean;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     PopulatedFollowerUserRelationshipResponseDto:
 *       type: object
 *       required:
 *         - primaryUserId
 *         - secondaryUserId
 *         - pending
 *         - following
 *         - blocked
 *       properties:
 *         primaryUserId:
 *           type: RestrictedUserResponseDto
 *           description: Requesting user populated entity
 *         secondaryUserId:
 *           type: string
 *           description: Requested user id
 *         pending:
 *           type: boolean
 *           description: Whether the relationship is pending
 *         following:
 *           type: boolean
 *           description: Whether the requesting user successfully followed the requested user
 *         blocked:
 *           type: boolean
 *           description: Whether the requesting user blocked the requested user
 *       example:
 *         primaryUserId: {
 *           _id: 63e053919952420d0bfb7571
 *           username: johndoe
 *           firstName: John
 *           lastName: Doe
 *           profilePicture: default
 *           private: false
 *           verified: false
 *         }
 *         secondaryUserId: 63e053919952420d0bfb7571
 *         pending: false
 *         following: true
 *         blocked: false
 */
export class PopulatedFollowerUserRelationshipResponseDto
  implements Omit<UserRelationshipResponseDto, 'primaryUserId'>
{
  public primaryUserId: RestrictedUserResponseDto;
  public secondaryUserId: string;
  public pending: boolean;
  public following: boolean;
  public blocked: boolean;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     PopulatedFollowingUserRelationshipResponseDto:
 *       type: object
 *       required:
 *         - primaryUserId
 *         - secondaryUserId
 *         - pending
 *         - following
 *         - blocked
 *       properties:
 *         primaryUserId:
 *           type: string
 *           description: Requested user id
 *         secondaryUserId:
 *           type: RestrictedUserResponseDto
 *           description: Requesting user populated entity
 *         pending:
 *           type: boolean
 *           description: Whether the relationship is pending
 *         following:
 *           type: boolean
 *           description: Whether the requesting user successfully followed the requested user
 *         blocked:
 *           type: boolean
 *           description: Whether the requesting user blocked the requested user
 *       example:
 *         primaryUserId: 63e053919952420d0bfb7571
 *         secondaryUserId: {
 *           _id: 63e053919952420d0bfb7571
 *           username: johndoe
 *           firstName: John
 *           lastName: Doe
 *           profilePicture: default
 *           private: false
 *           verified: false
 *         }
 *         pending: false
 *         following: true
 *         blocked: false
 */
export class PopulatedFollowingUserRelationshipResponseDto
  implements Omit<UserRelationshipResponseDto, 'secondaryUserId'>
{
  public primaryUserId: string;
  public secondaryUserId: RestrictedUserResponseDto;
  public pending: boolean;
  public following: boolean;
  public blocked: boolean;
}

export class UserRequestDto {
  @Optional()
  public phoneCountryCode?: string = undefined;

  @Optional()
  public phoneNumber?: string = undefined;

  @Optional()
  public username?: string = undefined;

  @Optional()
  public _id?: string = undefined;
}

export class UserRequestQueryDomain {
  public phoneCountryCode?: string;
  public phoneNumber?: string;
  public username?: string;
  public _id?: string;
}
