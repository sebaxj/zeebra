import { Field, InputType, ObjectType } from 'type-graphql';

interface IVerificationCode {
  phoneCountryCode: string;
  phoneNumber: string;
  code: string;
}

@InputType()
class CreateVerificationCodeDto implements Partial<IVerificationCode> {
  @Field()
  public phoneNumber: string;

  @Field()
  public phoneCountryCode: string;
}

@InputType()
class CheckVerificationCodeDto implements Partial<IVerificationCode> {
  @Field()
  public phoneNumber: string;

  @Field()
  public phoneCountryCode: string;

  @Field()
  public code: string;
}

@ObjectType()
class VerificationResponseDto implements Partial<IVerificationCode> {
  @Field({ nullable: true })
  public phoneNumber?: string;

  @Field({ nullable: true })
  public phoneCountryCode?: string;

  @Field({ nullable: true })
  public firstName?: string;
}

export { CreateVerificationCodeDto, CheckVerificationCodeDto, VerificationResponseDto };
