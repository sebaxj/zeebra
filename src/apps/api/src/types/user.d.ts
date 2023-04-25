/**
 * Globally available User interfaces and types
 */
namespace UserTypes {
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
   * interface InviteDto
   */
  interface InviteLocationDto extends PostTypes.GeoJSONPoint {
    properties: {
      name: string;
      address: string;
      message: string;
    };
    public: boolean;
  }

  /**
   * interface InviteUsersRequestDto
   */
  interface InviteUsersRequestDto {
    userId: string;
    inviterName: string;
    inviteUsers: string[];
    location: InviteLocationDto;
  }

  /**
   * interface InviteUsersRequestDomain
   */
  interface InviteUsersRequestDomain extends InviteUsersRequestDto {}

  /**
   * CreateNewUserDto interface
   */
  interface CreateNewUserDto {
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    email?: string | undefined;
    phoneCountryCode?: string | undefined;
    phoneNumber?: string | undefined;
    googleAuth?: boolean | undefined;
  }

  /**
   * CreateNewUserDomain interface
   */
  interface CreateNewUserDomain extends CreateNewUserDto {}

  /**
   * UserRequestDto interface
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
   * UserResponseFullDto interface
   */
  interface UserResponseFullDto extends UserResponseRestrictedDto {
    email: nullOrString;
    googleAuth: nullOrBoolean;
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
