import { Request, Response } from 'express';
import response from '../utils/response';
import 'dotenv/config';
import { AWS_S3_BUCKET, HttpStatus } from '../utils/constants';
import UserService from '../services/user.service';
import SmsService from '../services/sms.service';
import { UserEntity } from '../models/user.model';
import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql';
import { Service } from 'typedi';
import {
  CreateNewUserDto,
  UpdateUserRequestDto,
  UserResponseDto,
  UserResponseFullDto,
  UserResponseRestrictedDto,
} from '../types/user.types';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
} from '../types/verificationCode.types';
import { Context } from '../services/auth.service';
import JwtService from '../services/jwt.service';
import { UserRelationshipEntity } from '../models/userRelationship.model';
import { ReportedUserEntity } from '../models/reportedUser.model';
import AWS from 'aws-sdk';
import S3Service from '../services/s3.service';
import CloudfrontService from '../services/cloudfront.service';
import { createLog, Logger } from '../utils/logger';

@Service()
@Resolver((of) => UserEntity)
export default class UserController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly smsService: SmsService,
    private readonly userService: UserService,
    private readonly s3Service: S3Service,
    private readonly cloudfrontService: CloudfrontService,
  ) {}

  @Authorized()
  @Query((returns) => UserResponseDto)
  public async getUser(
    @Arg('id') id: string,
    @Ctx() ctx: Context,
  ): Promise<typeof UserResponseDto> {
    const userResponseDto: typeof UserResponseDto = await this.userService.getUserById(
      ctx.jwt.id,
      id,
    );
    return userResponseDto;
  }

  @Authorized()
  @Mutation((returns) => null)
  public async requestVerificationCode(
    @Arg('data') createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<void> {
    if (createVerificationCodeDto.newUser) {
      // check if phone number belongs to a registered user
      await this.userService.findPhoneNumber(createVerificationCodeDto);
    }

    const verificationCode: string = await this.userService.createVerificationCode(
      createVerificationCodeDto,
    );

    // send SMS to user
    await this.smsService.sendVerificationCode(
      createVerificationCodeDto.phoneCountryCode + createVerificationCodeDto.phoneNumber,
      verificationCode,
    );
  }

  @Authorized()
  @Mutation((returns) => null)
  public async verifyCode(
    @Arg('data') checkVerificationCodeDto: CheckVerificationCodeDto,
  ): Promise<void> {
    // check if phone number and verification code match
    await this.userService.verifyCode(checkVerificationCodeDto);
  }

  @Mutation((returns) => UserResponseFullDto)
  public async createUser(
    @Arg('data') createNewUserDto: CreateNewUserDto,
  ): Promise<UserResponseFullDto> {
    const userResponseFullDto: UserResponseFullDto = await this.userService.creatUser(
      createNewUserDto,
    );

    userResponseFullDto.token = this.jwtService.signJWT(userResponseFullDto);
    return userResponseFullDto;
  }

  @Mutation((returns) => UserResponseFullDto)
  public async loginUser(
    @Arg('username') username: string,
    @Arg('password') password: string,
  ): Promise<UserResponseFullDto> {
    const userResponseFullDto: UserResponseFullDto = await this.userService.loginUser(
      username,
      password,
    );

    userResponseFullDto.token = this.jwtService.signJWT(userResponseFullDto);
    return userResponseFullDto;
  }

  public async updateProfilePicture(
    req: Request,
    res: Response,
  ): Promise<Response<any, Record<string, any>>> {
    try {
      // upload new image to s3
      if (req.file === null || req.file === undefined) {
        return res
          .status(HttpStatus.BAD_REQUEST)
          .json(response(null, 'Error uploading the profile picture to S3.', null));
      }

      // update user profile picture
      const userResponseFullDto: UserResponseFullDto = await this.userService.updateProfilePicture(
        req.body.jwt._id as string,
        (req.file as Express.Multer.File & { location: string }).location,
      );

      // return OK response
      return res.status(HttpStatus.OK).json(response(userResponseFullDto, null, null));
    } catch (err: unknown) {
      // error updating profile picture
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
    }
  }

  @Authorized()
  @Mutation((returns) => UserResponseFullDto)
  public async updateUser(
    @Arg('data') updateUserRequestDto: UpdateUserRequestDto,
    @Ctx() ctx: Context,
  ): Promise<UserResponseFullDto> {
    const userResponseDto: UserResponseFullDto = await this.userService.updateUser(
      ctx.jwt.id,
      updateUserRequestDto,
    );

    // create new JWT
    userResponseDto.token = this.jwtService.signJWT(userResponseDto);
    return userResponseDto;
  }

  @Authorized()
  @Mutation((returns) => [UserResponseRestrictedDto])
  public async searchUser(
    @Arg('queryString') queryString: string,
    @Ctx() ctx: Context,
  ): Promise<Array<UserResponseRestrictedDto>> {
    const users: UserResponseRestrictedDto[] = await this.userService.searchUsers(
      ctx.jwt.id,
      queryString,
    );
    return users;
  }

  @Authorized()
  @Mutation((returns) => [UserResponseRestrictedDto])
  public async getAllUsers(@Ctx() ctx: Context): Promise<Array<UserResponseRestrictedDto>> {
    // get all users
    const users: UserResponseRestrictedDto[] = await this.userService.getAllUsers(ctx.jwt.id);
    return users;
  }

  @Authorized()
  @Mutation((returns) => UserRelationshipEntity, { nullable: true })
  public async followUser(
    @Arg('id') id: string,
    @Ctx() ctx: Context,
  ): Promise<UserRelationshipEntity | null> {
    const userRelationshipEntity: UserRelationshipEntity | null = await this.userService.followUser(
      ctx.jwt.id,
      id,
    );
    return userRelationshipEntity;
  }

  @Authorized()
  @Mutation((returns) => UserRelationshipEntity, { nullable: true })
  public async blockUser(
    @Arg('id') id: string,
    @Ctx() ctx: Context,
  ): Promise<UserRelationshipEntity | null> {
    const userRelationshipEntity: UserRelationshipEntity | null = await this.userService.followUser(
      ctx.jwt.id,
      id,
    );
    return userRelationshipEntity;
  }

  @Authorized()
  @Mutation((returns) => UserRelationshipEntity)
  public async reportUser(@Arg('id') id: string, @Ctx() ctx: Context): Promise<ReportedUserEntity> {
    const userRelationshipEntity: ReportedUserEntity = await this.userService.reportUser(
      ctx.jwt.id,
      id,
    );

    return userRelationshipEntity;
  }

  @Authorized()
  @Mutation((returns) => null)
  public async deleteUser(@Ctx() ctx: Context, @Arg('password') password: string): Promise<void> {
    // delete the user
    const userResponseFullDto: UserResponseFullDto = await this.userService.deleteUser(
      ctx.jwt.id,
      password,
    );

    const profilePictureKeys: string[] = [
      `profile-pictures/${userResponseFullDto.profilePicture}-50`,
      `profile-pictures/${userResponseFullDto.profilePicture}-250`,
      `profile-pictures/${userResponseFullDto.profilePicture}-500`,
      `profile-pictures/${userResponseFullDto.profilePicture}-1000`,
    ];

    // delete profile picture from S3
    const s3Response: Promise<Array<string | undefined>> = this.s3Service.deleteFromS3({
      Bucket: AWS_S3_BUCKET,
      Delete: {
        Objects: profilePictureKeys.map((key: string) => ({ Key: key })),
      },
    });

    // invalidate profile picture
    const cloudFrontResponse: Promise<void | AWS.CloudFront.CreateInvalidationResult> =
      this.cloudfrontService.invalidateFiles(
        process.env.AWS_CLOUDFRONT_DIST_ID!,
        profilePictureKeys.map((key: string) => `/${key}`),
      );

    Promise.allSettled([s3Response, cloudFrontResponse]).then(
      (
        results: [
          PromiseSettledResult<Array<string | undefined>>,
          PromiseSettledResult<void | AWS.CloudFront.CreateInvalidationResult>,
        ],
      ) => {
        if (results[0].status === 'rejected') {
          Logger.error(
            createLog(
              'Error deleting profile picture from S3',
              results[0].reason,
              results[0].reason,
            ),
          );
        }
        if (results[1].status === 'rejected') {
          Logger.error(
            createLog(
              'Error deleting profile picture from S3',
              results[1].reason,
              results[1].reason,
            ),
          );
        }
      },
    );
  }
}
