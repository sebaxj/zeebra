/**
 * Globally available User interfaces and types
 */
namespace UserTypes {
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
  interface PhoneVerificationRequestDto {
    phoneCountryCode: string;
    phoneNumber: string;
  }

  /**
   * @swagger
   * components:
   *   schemas:
   *     PhoneCodeVerificationRequestDto:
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
   *         verified: false
   */
  interface PhoneCodeVerificationRequestDto extends PhoneVerificationRequestDto {
    code?: string;
    verified?: boolean;
  }

  interface PhoneVerificationRequestDomain extends PhoneVerificationRequestDto {}

  interface PhoneCodeVerificationRequestDomain extends PhoneCodeVerificationRequestDto {}

  /**
   * GoogleUserDomain
   */
  interface GoogleUserDomain {
    id: string;
    email: string;
    verifiedEmail: boolean;
    firstName: string;
    lastName: string;
  }

  /**
   * CreateWaitlistUserDto
   */
  interface CreateWaitlistUserDto {
    email: string;
    firstName: string;
    lastName: string;
  }

  /**
   * CreateWaitlistUserDomain
   */
  interface CreateWaitlistUserDomain extends CreateWaitlistUserDto {}

  /**
   * interface WaitlistUserResponseDomain
   */
  interface WaitlistUserResponseDomain {
    _id: string;
    email: string;
    firstName: string;
    lastName: string;
    createdAt: Date;
    updatedAt: Date;
  }

  /**
   * interface WaitlistUserResponseDto
   */
  interface WaitlistUserResponseDto {
    email: string;
    firstName: string;
    lastName: string;
  }

  /**
   * @swagger
   * components:
   *   schemas:
   *     CreateNewUserDto:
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
  interface CreateNewUserDto {
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    email?: string | undefined;
    phoneCountryCode?: string | undefined;
    phoneNumber?: string | undefined;
  }

  /**
   * CreateNewUserDomain interface
   */
  interface CreateNewUserDomain extends CreateNewUserDto {}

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
   *       example:
   *         username: johndoe
   *         password: 1234abcD!
   */
  interface UserRequestDto {
    _id?: nullOrString;
    password?: nullOrString;
    username?: nullOrString;
    email?: nullOrString;
  }

  /**
   * UserRequestDomain interface
   */
  interface UserRequestDomain {
    _id?: nullOrString;
    password?: nullOrString;
    username?: nullOrString;
    email?: nullOrString;
  }

  /**
   * FollowUserRequestDto interface
   */
  interface FollowUserRequestDto {
    _id: string;
    followUsername: string;
  }

  /**
   * FollowUserRequestDomain interface
   */
  interface FollowUserRequestDomain extends FollowUserRequestDto {}

  /**
   * BlockUserRequestDto interface
   */
  interface BlockUserRequestDto {
    _id: string;
    blockUsername: string;
  }

  /**
   * BlockUserRequestDomain interface
   */
  interface BlockUserRequestDomain extends BlockUserRequestDto {}

  /**
   * ReportUserRequestDto interface
   */
  interface ReportUserRequestDto {
    username: string;
    reportedById: string;
  }

  /**
   * ReportUserRequestDomain interface
   */
  interface ReportUserRequestDomain extends ReportUserRequestDto {
    userId: string;
  }

  /**
   * UpdateUserRequestDto interface
   */
  interface UpdateUserRequestDto {
    username?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    private?: boolean;
    phoneCountryCode?: string;
    phoneNumber?: string;
    onesignalId?: string;
  }

  /**
   * UpdateUserRequestDomain interface
   */
  interface UpdateUserRequestDomain extends UpdateUserRequestDto {}

  /**
   * ReportUserResponseDto interface
   */
  interface ReportUserResponseDto {
    userId: string;
    reportedById: string;
  }

  /**
   * ReportUserResponseDomain interface
   */
  interface ReportUserResponseDomain extends ReportUserResponseDto {
    _id: string;
  }

  /**
   * UserRelationshipResponseDto interface
   */
  interface UserRelationshipResponseDto extends UserRelationshipResponseDomain {}

  /**
   * UserRelationshipResponseDomain interface
   */
  interface UserRelationshipResponseDomain {
    primaryUserId: string;
    secondaryUserId: string;
    pending: boolean;
    following: boolean;
    blocked: boolean;
  }

  /**
   * PopulatedFollowerRelationshipResponseDomain interface
   */
  interface PopulatedFollowerRelationshipResponseDomain
    extends Omit<UserRelationshipResponseDomain, 'primaryUserId'> {
    primaryUserId: {
      _id: string;
      profilePicture: string;
      username: string;
      firstName: string;
      lastName: string;
      private: boolean;
      verified: boolean;
    };
  }

  /**
   * PopulatedFollowerRelationshipResponseDto interface
   */
  interface PopulatedFollowerRelationshipResponseDto
    extends PopulatedFollowerRelationshipResponseDomain {}

  /**
   * PopulatedFollowingRelationshipResponseDomain interface
   */
  interface PopulatedFollowingRelationshipResponseDomain
    extends Omit<UserRelationshipResponseDomain, 'secondaryUserId'> {
    secondaryUserId: {
      _id: string;
      profilePicture: string;
      username: string;
      firstName: string;
      lastName: string;
      private: boolean;
      verified: boolean;
    };
  }

  /**
   * PopulatedFollowerRelationshipResponseDto interface
   */
  interface PopulatedFollowingRelationshipResponseDto
    extends PopulatedFollowingRelationshipResponseDomain {}

  /**
   * UserPasswordResetRequestDto interface
   */
  interface UserPasswordResetRequestDto {
    _id: string;
    token: string;
    password: string;
  }

  /**
   * UserPasswordResetRequestDomain interface
   */
  interface UserPasswordResetRequestDomain {
    _id: string;
    token: string;
    password: string;
  }

  /**
   * UserPasswordResetResponseDomain interface
   */
  interface UserPasswordResetResponseDomain {
    _id: string;
    username: string;
    firstName: string;
    lastName: string;
    phoneCountryCode: string;
    phoneNumber: string;
    token: string;
  }

  /**
   * UserResponseRestrictedDto interface
   */
  interface UserResponseRestrictedDto {
    _id: string;
    profilePicture: nullOrString;
    username: nullOrString;
    firstName: nullOrString;
    lastName: nullOrString;
    private: nullOrBoolean;
    verified: nullOrBoolean;
    onesignalId: nullOrString;
  }

  /**
   * @swagger
   * components:
   *   schemas:
   *     UserResponseFullDto:
   *       type: object
   *       required:
   *         - username
   *         - password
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
   *         email:
   *           type: string
   *           description: The email of the user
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
   *         email: undefined
   *         private: false
   *         verified: false
   */
  interface UserResponseFullDto extends UserResponseRestrictedDto {
    email: nullOrString;
    phoneCountryCode: nullOrString;
    phoneNumber: nullOrString;
  }

  /**
   * UserResponseDomain interface
   */
  interface UserResponseDomain extends UserResponseFullDto {
    password: nullOrString;
  }

  /**
   * UserEntity interface
   */
  interface UserEntity extends UserResponseDomain {
    createdAt: nullOrDate;
    updatedAt: nullOrDate;
  }
}
