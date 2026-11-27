import { IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Length, Matches } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';
import { Course, Gender, Role } from "@prisma/client";

export class AuthDtos {
  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{4,30}$/)
  password: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  // @ApiProperty()
  // @IsString()
  // @IsNotEmpty()
  // gender: Gender;

  // @ApiProperty()
  // @IsString()
  // @IsNotEmpty()
  // rollno: string;

  // @ApiProperty()
  // @IsString()
  // @IsNotEmpty()
  // phonenumber: string;

  // @ApiProperty()
  // @IsString()
  // @IsNotEmpty()
  // designation: string;

  // @ApiProperty()
  // @IsNotEmpty()
  // @IsInt()
  // gradyear: number;

  // @ApiProperty()
  // @IsString()
  // @IsNotEmpty()
  // addr: string;

  // @ApiProperty()
  // @IsString()
  // @IsNotEmpty()
  // course: Course;
}

export class SignInDTO {
  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class VerifyOTPDTO {
  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: "123456" })
  @IsString()
  @Matches(/^\d{6}$/, { message: "otp must be a 6-digit code" })
  otp: string;
}

export class VerifyEmailDTO {
  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;
}

export class UpdateUserDto {
  @ApiProperty()
  email: string;
  name?: string;
  gender?: Gender;
  rollno?: string;
  phonenumber?: string;
  designation?: string;
  gradyear?: number;
  addr?: string;
  course?: Course;
}

export class DeleteUserDTO {
  @ApiProperty()
  email: string;
}

export class ForgotPasswordDTO {
  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;
}


export class ResendOtpDTO {
  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;
}

export class ResetPasswordDTO {
  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: "123456" })
  @IsString()
  @Matches(/^\d{6}$/, { message: "otp must be a 6-digit code" })
  otp: string;

  @ApiProperty()
  @IsString()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,64}$/, {
    message: "password needs 8+ characters with upper and lower case, a number and a symbol",
  })
  newPassword: string;
}

export class SsoExchangeDTO {
  @ApiProperty({ description: "Access token issued by Keycloak" })
  @IsString()
  @IsNotEmpty()
  token: string;
}
