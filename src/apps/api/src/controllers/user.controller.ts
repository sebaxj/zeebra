/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import AWS from 'aws-sdk';
import { PromiseResult } from 'aws-sdk/lib/request';
import { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import axios from 'axios';
import { response } from '../types/responseDto.interface';
import 'dotenv/config';
import {
  HttpStatus,
  MAX_COOKIE_AGE,
  ErrorCode,
  AWS_REGION,
  AWS_S3_BUCKET,
} from '../utils/constants';
import { Logger, createLog } from '../utils/logger';
import UserService from '../services/user.service';
import UserMapper from '../mappers/user.mapper';
import JwtService from '../services/jwt.service';
import SmsService from '../services/sms.service';
import PostService from '../services/post.service';
import PostMapper from '../mappers/post.mapper';
import CommentService from '../services/comment.service';
import CloudfrontService from '../services/cloudfront.service';
import EventMapper from '../mappers/event.mapper';

const userService = new UserService();
const userMapper = new UserMapper();
const jwtService = new JwtService();
const smsService = new SmsService();
const postMapper = new PostMapper();
const postService = new PostService(postMapper);
const commentService = new CommentService();
const cloudFrontService = new CloudfrontService();

//--------
// POST '/register'
//--------
export const createUser = async (req: Request, res: Response) => {
  try {
    // map the request body to the CreateNewUserDomain interface
    const newUserDomain: UserTypes.CreateNewUserDomain = userMapper.createNewUserDtoToDomain({
      username: req.body.username,
      password: req.body.password,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      phoneCountryCode: req.body.phoneCountryCode,
      phoneNumber: req.body.phoneNumber,
    });

    // create the user
    const savedUserDomain: UserTypes.UserResponseDomain = await userService.createNewUser(
      newUserDomain,
    );

    // create the JWT
    const jwtToken: string = jwtService.signJWT(savedUserDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    // send sms to user
    await smsService.sendSmsToNewUser(
      ((savedUserDomain.phoneCountryCode as string) + savedUserDomain.phoneNumber) as string,
      savedUserDomain._id,
    );

    // return OK response
    return res
      .status(HttpStatus.CREATED)
      .json(response(userMapper.UserResponseDomainToFullDto(savedUserDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/verify?code=<code>'
//--------
export const verifyUser = async (req: Request, res: Response) => {
  try {
    // get the code from the query
    // check if the code is valid for user from JWT
    // if valid, update the user's verified status
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.confirmUser(
      req.body.jwt.id,
      req.query.code as string,
    );

    // create the JWT
    const jwtToken: string = jwtService.signJWT(userResponseDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// GET '/login'
//--------
export const loginUser = async (req: Request, res: Response) => {
  try {
    // attempt to login user
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.loginUser(
      userMapper.userRequestDtoToDomain({
        username: req.body.username,
        password: req.body.password,
      }),
    );

    // create JWT
    const jwtToken: string = jwtService.signJWT(userResponseDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// GET '/google-auth'
//--------
export const googleAuth = async (req: Request, res: Response) => {
  try {
    // get sign in link
    const authorizeUrl: string = await userService.getGoogleAuthURL();

    // redirect to the sign in link
    return res.redirect(authorizeUrl);
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/google-auth-redirect'
//--------
export const googleAuthRedirect = async (req: Request, res: Response) => {
  try {
    if (req.query.error) {
      Logger.error(
        createLog(ErrorCode.GOOGLE_AUTH_REDIRECT_ERROR, req.query.error as string, null),
      );
      return res.redirect('/');
    }

    // create oAuth2Client
    const oAuth2Client = new OAuth2Client(
      process.env.GOOGLE_AUTH_CLIENT_ID,
      process.env.GOOGLE_AUTH_CLIENT_SECRET,
      process.env.GOOGLE_AUTH_REDIRECT_URI,
    );

    // get token from code
    const token = await oAuth2Client.getToken(req.query.code as string);
    oAuth2Client.setCredentials(token.tokens);

    // get user information from google api GET request
    const googleUser = await axios
      .get(
        `https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${oAuth2Client.credentials.access_token}`,
        {
          headers: {
            Authorization: `Bearer ${token.tokens.id_token}`,
          },
        },
      )
      .then((res) => res.data)
      .catch((err) => {
        throw new Error(err.message);
      });

    // if Google user is not verified, return error
    if (!googleUser.verified_email) {
      Logger.error(
        createLog(ErrorCode.GOOGLE_AUTH_REDIRECT_ERROR, 'Google user is not verified', null),
      );
      return res.redirect('/');
    }

    const userResponseDomain: UserTypes.UserResponseDomain =
      await userService.handleGoogleAuthRedirect(userMapper.googleUserDtoToDomain(googleUser));

    // create JWT
    const jwtToken: string = jwtService.signJWT(userResponseDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// GET '/logout'
//--------
export const logoutUser = async (req: Request, res: Response) => {
  res.clearCookie('jwt');
  return res.redirect('/');
};

//--------
// PUT '/profile-picture'
//--------
export const updateProfilePicture = async (req: Request, res: Response) => {
  try {
    // upload new image to s3
    if (req.file === null) {
      return res
        .status(HttpStatus.BAD_REQUEST)
        .json(response(null, 'Error uploading the profile picture to S3.', null));
    }

    // update user profile picture
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.updateProfilePicture(
      userMapper.userRequestDtoToDomain({ username: req.params.username as string }),
      (req.file as any).location,
    );

    // create JWT
    const jwtToken: string = jwtService.signJWT(userResponseDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    // error updating profile picture
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// PUT '/:id'
//--------
export const updateUser = async (req: Request, res: Response) => {
  try {
    // if user is authorized with Google, only allow username and phone number update
    let updateUserRequestDomain: UserTypes.UpdateUserRequestDomain;
    if (req.body.jwt.googleAuth === true) {
      updateUserRequestDomain = userMapper.updateUserRequestDtoToDomain({
        username: req.body.username,
        private: req.body.private,
        phoneCountryCode: req.body.phoneCountryCode,
        phoneNumber: req.body.phoneNumber,
        onesignalId: req.body.onesignalId,
      });
    } else {
      updateUserRequestDomain = userMapper.updateUserRequestDtoToDomain({
        username: req.body.username,
        email: req.body.email,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        private: req.body.private,
        phoneCountryCode: req.body.phoneCountryCode,
        phoneNumber: req.body.phoneNumber,
        onesignalId: req.body.onesignalId,
      });
    }

    // update user
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.updateUser(
      userMapper.userRequestDtoToDomain({
        _id: req.body.jwt.id as string,
      }),
      updateUserRequestDomain,
    );

    // create new JWT
    const jwtToken: string = jwtService.signJWT(userResponseDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// PUT '/:id/password'
//--------
export const updatePassword = async (req: Request, res: Response) => {
  try {
    // if user is authorized with Google, return unauthorized
    if (req.body.jwt.googleAuth === true) {
      return res
        .status(HttpStatus.UNAUTHORIZED)
        .json(response(null, 'Error: cannot update password if logged-in with Google.', null));
    }

    // update new password
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.updateUserPassword(
      userMapper.userRequestDtoToDomain({
        _id: req.body.jwt.id,
        password: req.body.password,
      }),
      req.body.newPassword,
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/password-reset/request'
//--------
export const requestPasswordReset = async (req: Request, res: Response) => {
  try {
    // get password reset token
    const userPasswordResetDomain: UserTypes.UserPasswordResetResponseDomain =
      await userService.requestPasswordReset(
        userMapper.userRequestDtoToDomain({ username: req.body.username }),
      );

    // send text to user
    await smsService.sendPasswordResetSms(userPasswordResetDomain);

    // return OK response
    return res.status(HttpStatus.OK).json(response('OK', null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// PUT '/password-reset/reset?id=<userId>&token=<resetToken>'
//--------
export const userResetPassword = async (req: Request, res: Response) => {
  try {
    // reset user password
    await userService.resetPassword(
      userMapper.userPasswordResetRequestDtoToDomain({
        _id: req.query.id as string,
        token: req.query.token as string,
        password: req.body.password,
      }),
    );

    // return OK response
    return res.status(HttpStatus.OK).json(response('OK', null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// GET '/:id'
//--------
export const getUser = async (req: Request, res: Response) => {
  try {
    // get user
    const userResponseDto:
      | UserTypes.UserResponseFullDto
      | UserTypes.UserResponseRestrictedDto
      | null = await userService.getUser(
      userMapper.userRequestDtoToDomain({ _id: req.params.id as string }),
      req.body.jwt.id,
    );

    // return OK response
    return res.status(HttpStatus.OK).json(response(userResponseDto, null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/search?q=<searchQuery>'
//--------
export const searchUser = async (req: Request, res: Response) => {
  try {
    // search user
    const userResponseDomains: UserTypes.UserResponseDomain[] = await userService.searchUsers(
      req.query.q as string,
      req.body.jwt.id,
    );

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        userResponseDomains.map((userResponseDomain: UserTypes.UserResponseDomain) =>
          userMapper.UserResponseDomainToRestrictedDto(userResponseDomain),
        ),
        null,
        null,
      ),
    );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// GET '/search/all'
//--------
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    // get all users
    const userResponseDomains: UserTypes.UserResponseDomain[] = await userService.getAllUsers(
      req.body.jwt.id,
    );

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        userResponseDomains.map((userResponseDomain: UserTypes.UserResponseDomain) =>
          userMapper.UserResponseDomainToRestrictedDto(userResponseDomain),
        ),
        null,
        null,
      ),
    );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/follow/:followUser'
//--------
export const followUser = async (req: Request, res: Response) => {
  try {
    // follow user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain =
      await userService.followUser(
        userMapper.followUserRequestDtoToDomain({
          _id: req.body.jwt.id,
          followUsername: req.params.followUser as string,
        }),
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:username/follow/accept/:accetUser'
//--------
export const acceptFollowUser = async (req: Request, res: Response) => {
  try {
    // accept follow request
    const userRelationshipResponseDomains: UserTypes.UserRelationshipResponseDomain[] =
      await userService.acceptFollowRequest(
        userMapper.followUserRequestDtoToDomain({
          _id: req.body.jwt.id,
          followUsername: req.params.acceptUser as string,
        }),
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          userRelationshipResponseDomains.map(userMapper.userRelationshipResponseDomainToDto),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:id/followers'
//--------
export const searchFollowers = async (req: Request, res: Response) => {
  try {
    // get followers
    const userRelationshipDomains: UserTypes.PopulatedFollowerRelationshipResponseDomain[] =
      await userService.searchFollowers(req.params.id as string, req.body.userIds as string[]);

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        userRelationshipDomains.map(
          (relationship: UserTypes.PopulatedFollowerRelationshipResponseDomain) =>
            userMapper.populatedFollowerRelationshipResponseDomainToDto(relationship),
        ),
        null,
        null,
      ),
    );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:id/following'
//--------
export const searchFollowing = async (req: Request, res: Response) => {
  try {
    // get following
    const userRelationshipDomains: UserTypes.PopulatedFollowingRelationshipResponseDomain[] =
      await userService.searchFollowing(req.params.id as string, req.body.userIds as string[]);

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        userRelationshipDomains.map(
          (relationship: UserTypes.PopulatedFollowingRelationshipResponseDomain) =>
            userMapper.populatedFollowingRelationshipResponseDomainToDto(relationship),
        ),
        null,
        null,
      ),
    );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:username/follow/reject/:rejectUser'
//--------
export const rejectFollowUser = async (req: Request, res: Response) => {
  try {
    // reject follow request
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain =
      await userService.rejectFollowRequest(
        userMapper.followUserRequestDtoToDomain({
          _id: req.body.jwt.id,
          followUsername: req.params.rejectUser as string,
        }),
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// post '/unfollow/:unfollowUser'
//--------
export const unfollowUser = async (req: Request, res: Response) => {
  try {
    // unfollow user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain =
      await userService.unfollowUser(
        userMapper.followUserRequestDtoToDomain({
          _id: req.body.jwt.id,
          followUsername: req.params.unfollowUser as string,
        }),
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:username/block/:blockUser'
//--------
export const blockUser = async (req: Request, res: Response) => {
  try {
    // block user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain =
      await userService.blockUser(
        userMapper.blockUserRequestDtoToDomain({
          _id: req.body.jwt.id,
          blockUsername: req.params.blockUser as string,
        }),
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:username/unblock/:unblockUser'
//--------
export const unblockUser = async (req: Request, res: Response) => {
  try {
    // unblock user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain =
      await userService.unblockUser(
        userMapper.blockUserRequestDtoToDomain({
          _id: req.body.jwt.id,
          blockUsername: req.params.unblockUser as string,
        }),
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:username/report/:reportUser'
//--------
export const reportUser = async (req: Request, res: Response) => {
  try {
    // report user
    const userReportResponseDomain: UserTypes.ReportUserResponseDomain =
      await userService.reportUser(
        userMapper.reportUserRequestDtoToDomain({
          username: req.params.reportUser as string,
          reportedById: req.body.jwt.id,
        }),
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(userMapper.reportUserResponseDomainToDto(userReportResponseDomain), null, null),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:username/event'
//--------
export const createEvent = async (req: Request, res: Response) => {
  try {
    // invite users
    const userInviteResponse: boolean = await userService.inviteUsers(
      EventMapper.createEventDtoToDomain({
        type: req.body.type,
        hostId: req.body.jwt.id,
        inviteUsers: req.body.inviteUsers,
        inviteExtras: req.body.inviteExtras,
        location: req.body.location,
        time: req.body.time,
        name: req.body.name,
        address: req.body.address,
        description: req.body.description,
        public: req.body.public,
      }),
      req.body.jwt.firstName,
    );

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        {
          response: userInviteResponse,
          invited: req.body.inviteUsers,
          location: req.body.location,
        },
        null,
        null,
      ),
    );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// DELETE '/:username/delete'
//--------
export const deleteUser = async (req: Request, res: Response) => {
  try {
    // delete the user
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.deleteUser(
      userMapper.userRequestDtoToDomain({
        _id: req.body.jwt.id,
        username: req.params.username as string,
        password: req.body.password,
      }),
    );

    // get post keys
    const postResponseDomains: PostTypes.PostResponseDomain[] = await postService.getAllPosts(
      postMapper.postRequestDtoToDomain({ owner: userResponseDomain._id }),
    );

    // asynchronously delete the user's posts, comments, comment replies, likes, saved posts, user relationships, s3 posts, and s3 profile pictures
    const deleteAllPosts: object = postService.deleteAllPostsByOwner(userResponseDomain._id);
    const deleteAllComments: object = commentService.deleteAllCommentsByOwner(
      userResponseDomain._id,
    );

    // delete the posts and profile picture from AWS
    AWS.config.update({
      region: AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
    });
    const s3 = new AWS.S3();

    // construct array of post keys to delete
    const postKeys: AWS.S3.ObjectIdentifier[] = [];
    const cloudFrontKeys: string[] = [];
    for (let i = 0; i < postResponseDomains.length; i++) {
      postKeys.push({ Key: 'posts/' + postResponseDomains[i]?.mediaKey + '-50' });
      postKeys.push({ Key: 'posts/' + postResponseDomains[i]?.mediaKey + '-250' });
      postKeys.push({ Key: 'posts/' + postResponseDomains[i]?.mediaKey + '-500' });
      postKeys.push({ Key: 'posts/' + postResponseDomains[i]?.mediaKey + '-1000' });
      cloudFrontKeys.push('/posts/' + postResponseDomains[i]?.mediaKey + '-50');
      cloudFrontKeys.push('/posts/' + postResponseDomains[i]?.mediaKey + '-250');
      cloudFrontKeys.push('/posts/' + postResponseDomains[i]?.mediaKey + '-500');
      cloudFrontKeys.push('/posts/' + postResponseDomains[i]?.mediaKey + '-1000');
    }

    // add profile picture key to invalidate
    if (userResponseDomain.profilePicture !== 'default') {
      postKeys.push({ Key: 'profile-pictures/' + userResponseDomain.profilePicture + '-50' });
      postKeys.push({ Key: 'profile-pictures/' + userResponseDomain.profilePicture + '-250' });
      postKeys.push({ Key: 'profile-pictures/' + userResponseDomain.profilePicture + '-500' });
      postKeys.push({ Key: 'profile-pictures/' + userResponseDomain.profilePicture + '-1000' });
      cloudFrontKeys.push('/profile-pictures/' + userResponseDomain.profilePicture + '-50');
      cloudFrontKeys.push('/profile-pictures/' + userResponseDomain.profilePicture + '-250');
      cloudFrontKeys.push('/profile-pictures/' + userResponseDomain.profilePicture + '-500');
      cloudFrontKeys.push('/profile-pictures/' + userResponseDomain.profilePicture + '-1000');
    }

    // paramaters for deleting posts
    const deletePostsParams: AWS.S3.DeleteObjectsRequest = {
      Bucket: AWS_S3_BUCKET,
      Delete: {
        Objects: postKeys,
      },
    };

    // delete posts and profile picture
    const deletedPostsAndProfilePictureResponse: Promise<void | PromiseResult<
      AWS.S3.DeleteObjectsOutput,
      AWS.AWSError
    >> = s3
      .deleteObjects(deletePostsParams)
      .promise()
      .catch((S3DeletePostsErr: unknown) => {
        // error deleting the user posts and profile picture in S3
        Logger.error(
          createLog(ErrorCode.AWS_ERROR, `User Posts: ${postResponseDomains}.`, S3DeletePostsErr),
        );
      });

    // invalidate files
    const cloudFrontResponse: Promise<void | AWS.CloudFront.CreateInvalidationResult> =
      cloudFrontService
        .invalidateFiles(process.env.AWS_CLOUDFRONT_DIST_ID as string, cloudFrontKeys)
        .catch((cloudFrontErr: unknown) => {
          // error deleting the posts and profile picture in CloudFront
          Logger.error(
            createLog(ErrorCode.AWS_ERROR, `User ID: ${userResponseDomain._id}.`, cloudFrontErr),
          );
        });

    // wait for all promises to resolve
    Promise.all([
      deleteAllPosts,
      deleteAllComments,
      deletedPostsAndProfilePictureResponse,
      cloudFrontResponse,
    ]).then((deleteResults) => {
      // return OK response
      return res
        .status(HttpStatus.OK)
        .clearCookie('jwt')
        .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
    });
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};
