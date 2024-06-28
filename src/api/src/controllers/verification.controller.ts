import { Arg, Resolver, FieldResolver, Root, Query } from 'type-graphql';
import { Service } from 'typedi';
import UserService from '../services/user.service.js';
import {
  CreateVerificationCodeDto,
  VerificationResponseDto,
} from '../types/verificationCode.types.js';
import VerificationService from '../services/verification.service.js';
import { UserEntity } from 'models/user.model.js';

@Service()
@Resolver((of) => VerificationResponseDto)
export default class VerificationController {
  constructor(
    private readonly userService: UserService,
    private readonly verificationService: VerificationService,
  ) {}

  @Query((returns) => VerificationResponseDto, { nullable: true })
  public async requestVerificationCode(
    @Arg('data') createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<VerificationResponseDto> {
    await this.verificationService.sendVerificationCode(createVerificationCodeDto);
    return createVerificationCodeDto;
  }

  @FieldResolver((returns) => String, { nullable: true })
  public async firstName(@Root() root: CreateVerificationCodeDto): Promise<string | null> {
    try {
      const user: UserEntity = await this.userService.findByPhoneNumber(root);
      return user.firstName;
    } catch {
      return null;
    }
  }
}
