import 'dotenv/config';
import { Request, Response } from 'express';
import response from '../utils/response';
import { AWS_S3_BUCKET, HttpStatus } from '../utils/constants';
import UserService from '../services/user.service';
import { Arg, Authorized, Ctx, ID, Info, Mutation, Query, Resolver } from 'type-graphql';
import { Service } from 'typedi';
import {
  CreateNewUserDto,
  UpdateUserRequestDto,
  UserRelationshipDto,
  UserDto,
  UserFullDto,
  UserRestrictedDto,
  ReportedUserDto,
} from '../types/user.types';
import { Context } from '../services/auth.service';
import JwtService from '../services/jwt.service';
import AWS from 'aws-sdk';
import S3Service from '../services/s3.service';
import CloudfrontService from '../services/cloudfront.service';
import { createLog, Logger } from '../utils/logger';
import { GraphQLResolveInfo } from 'graphql';
import { CheckVerificationCodeDto, VerificationResponseDto } from '../types/verificationCode.types';

@Service()
@Resolver()
export default class UserController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly userService: UserService,
    private readonly s3Service: S3Service,
    private readonly cloudfrontService: CloudfrontService,
  ) {}

  private isTokenRequested(info: GraphQLResolveInfo): boolean {
    return (
      info.fieldNodes[0]?.selectionSet?.selections.some((selection) => {
        return selection.kind === 'Field' && selection.name.value === 'token';
      }) ?? false
    );
  }

  @Authorized()
  @Query((returns) => UserDto)
  public async getUser(
    @Arg('id', (type) => ID) id: string,
    @Ctx() ctx: Context,
  ): Promise<typeof UserDto> {
    const userResponseDto: typeof UserDto = await this.userService.getUserById(ctx.jwt.id, id);
    return userResponseDto;
  }

  @Mutation((returns) => UserFullDto)
  public async createUser(@Arg('data') createNewUserDto: CreateNewUserDto): Promise<UserFullDto> {
    const userResponseFullDto: UserFullDto = await this.userService.creatUser(createNewUserDto);

    userResponseFullDto.token = this.jwtService.signJWT(userResponseFullDto);
    return userResponseFullDto;
  }

  @Mutation((returns) => UserFullDto)
  public async loginUser(
    @Arg('data') checkVerificationCodeDto: CheckVerificationCodeDto,
  ): Promise<UserFullDto> {
    const verificationResponseDto: VerificationResponseDto =
      await this.userService.verifyCode(checkVerificationCodeDto);
    const userFullDto: UserFullDto = await this.userService.loginUser(verificationResponseDto);

    userFullDto.token = this.jwtService.signJWT(userFullDto);

    return userFullDto;
  }

  public async updateProfilePicture(
    req: Request,
    res: Response,
  ): Promise<Response<any, Record<string, any>>> {
    try {
      // upload new image to s3
      if (!req.file) {
        return res
          .status(HttpStatus.BAD_REQUEST)
          .json(response(null, 'Error uploading the profile picture to S3.', null));
      }

      // update user profile picture
      const userResponseFullDto: UserFullDto = await this.userService.updateProfilePicture(
        req.body.jwt.id as string,
        (req.file as Express.Multer.File & { location: string }).location,
      );

      // return OK response
      return res.status(HttpStatus.OK).json(response(userResponseFullDto, null, null));
    } catch (err: unknown) {
      // error updating profile picture
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, `${JSON.stringify(err)}`, null));
    }
  }

  @Authorized()
  @Mutation((returns) => UserFullDto)
  public async updateUser(
    @Arg('data') updateUserRequestDto: UpdateUserRequestDto,
    @Info() info: GraphQLResolveInfo,
    @Ctx() ctx: Context,
  ): Promise<UserFullDto> {
    const userResponseDto: UserFullDto = await this.userService.updateUser(
      ctx.jwt.id,
      updateUserRequestDto,
    );

    // create new JWT
    if (this.isTokenRequested(info))
      userResponseDto.token = this.jwtService.signJWT(userResponseDto);
    return userResponseDto;
  }

  @Authorized()
  @Mutation((returns) => [UserRestrictedDto])
  public async searchUser(
    @Arg('queryString') queryString: string,
    @Ctx() ctx: Context,
  ): Promise<UserRestrictedDto[]> {
    const users: UserRestrictedDto[] = await this.userService.searchUsers(ctx.jwt.id, queryString);
    return users;
  }

  @Authorized()
  @Query((returns) => [UserRestrictedDto])
  public async getAllUsers(@Ctx() ctx: Context): Promise<UserRestrictedDto[]> {
    // get all users
    const users: UserRestrictedDto[] = await this.userService.getAllUsers(ctx.jwt.id);
    return users;
  }

  @Authorized()
  @Mutation((returns) => UserRelationshipDto, { nullable: true })
  public async followUser(
    @Arg('id', (type) => ID) id: string,
    @Info() info: GraphQLResolveInfo,
    @Ctx() ctx: Context,
  ): Promise<UserRelationshipDto | null> {
    const populateFields: string[] = [];
    if (info.fieldNodes[0]?.selectionSet?.selections) {
      for (const selection of info.fieldNodes[0].selectionSet.selections) {
        if (selection.kind === 'Field') {
          if (selection.selectionSet) {
            selection.selectionSet.selections.forEach((s) => {
              if (s.kind === 'Field') {
                populateFields.push(s.name.value);
              }
            });
          }
        }
      }
    }

    const userRelationshipEntity: UserRelationshipDto | null = await this.userService.followUser(
      ctx.jwt.id,
      id,
      populateFields,
    );
    return userRelationshipEntity;
  }

  @Authorized()
  @Mutation((returns) => UserRelationshipDto, { nullable: true })
  public async blockUser(
    @Arg('id', (type) => ID) id: string,
    @Info() info: GraphQLResolveInfo,
    @Ctx() ctx: Context,
  ): Promise<UserRelationshipDto | null> {
    const populateFields: string[] = [];
    if (info.fieldNodes[0]?.selectionSet?.selections) {
      for (const selection of info.fieldNodes[0].selectionSet.selections) {
        if (selection.kind === 'Field') {
          if (selection.selectionSet) {
            selection.selectionSet.selections.forEach((s) => {
              if (s.kind === 'Field') {
                populateFields.push(s.name.value);
              }
            });
          }
        }
      }
    }

    const userRelationshipEntity: UserRelationshipDto | null = await this.userService.blockUser(
      ctx.jwt.id,
      id,
      populateFields,
    );
    return userRelationshipEntity;
  }

  @Authorized()
  @Mutation((returns) => ReportedUserDto)
  public async reportUser(
    @Arg('id', (type) => ID) id: string,
    @Ctx() ctx: Context,
  ): Promise<ReportedUserDto> {
    const reportedUserDto: ReportedUserDto = await this.userService.reportUser(ctx.jwt.id, id);

    return reportedUserDto;
  }

  @Authorized()
  @Mutation((returns) => UserFullDto, { nullable: true })
  public async deleteUser(
    @Arg('data') checkVerificationCodeDto: CheckVerificationCodeDto,
    @Ctx() ctx: Context,
  ): Promise<UserFullDto | null> {
    const verificationResponseDto: VerificationResponseDto =
      await this.userService.verifyCode(checkVerificationCodeDto);

    // delete the user
    const userResponseFullDto: UserFullDto = await this.userService.deleteUser(
      verificationResponseDto,
      ctx.jwt.id,
    );

    const profilePictureKeys: string[] = [
      `profile-pictures/${userResponseFullDto.profilePicture}-50`,
      `profile-pictures/${userResponseFullDto.profilePicture}-250`,
      `profile-pictures/${userResponseFullDto.profilePicture}-500`,
      `profile-pictures/${userResponseFullDto.profilePicture}-1000`,
    ];

    // delete profile picture from S3
    const s3Response: Promise<(string | undefined)[]> = this.s3Service.deleteFromS3({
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

    await Promise.allSettled([s3Response, cloudFrontResponse]).then(
      (
        results: [
          PromiseSettledResult<(string | undefined)[]>,
          PromiseSettledResult<void | AWS.CloudFront.CreateInvalidationResult>,
        ],
      ) => {
        if (results[0].status === 'rejected') {
          Logger.error(
            createLog(
              'Error deleting profile picture from S3',
              `Profile picture key ${userResponseFullDto.profilePicture}`,
              results[0].reason,
            ),
          );
        }
        if (results[1].status === 'rejected') {
          Logger.error(
            createLog(
              'Error invalidating profile picture on CloudFront',
              `Profile picture key ${userResponseFullDto.profilePicture}`,
              results[1].reason,
            ),
          );
        }
      },
    );
    return userResponseFullDto;
  }
}
