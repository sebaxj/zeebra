import { Field, InputType, ObjectType } from 'type-graphql';

interface IVerificationCode {
  _id: string;
  id: string;
  phoneNumber: string;
  phoneCountryCode: string;
  code: string;
  newUser: boolean;
}

@InputType()
class CreateVerificationCodeDto implements Partial<IVerificationCode> {
  @Field()
  public phoneNumber: string;

  @Field()
  public phoneCountryCode: string;

  @Field({ nullable: true })
  public newUser?: boolean;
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
  @Field()
  public id: string;

  @Field({ nullable: true })
  public phoneNumber?: string;

  @Field({ nullable: true })
  public phoneCountryCode?: string;
}

export { CreateVerificationCodeDto, CheckVerificationCodeDto, VerificationResponseDto };
export type { IVerificationCode };
