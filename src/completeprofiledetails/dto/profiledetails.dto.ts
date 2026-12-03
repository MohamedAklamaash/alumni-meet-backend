import { ApiPropertyOptional } from "@nestjs/swagger";
import { Course, FoodPreference, Gender } from "@prisma/client";
import { IsEnum, IsInt, IsOptional, IsString, Matches, MaxLength, Max, Min } from "class-validator";

export class ProfileCompleteDTO {
    @ApiPropertyOptional({ enum: FoodPreference })
    @IsOptional()
    @IsEnum(FoodPreference)
    foodPreference?: FoodPreference;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(40)
    rollno?: string;

    @ApiPropertyOptional({ enum: Gender })
    @IsOptional()
    @IsEnum(Gender)
    gender?: Gender;

    @ApiPropertyOptional({ example: "+919876543210" })
    @IsOptional()
    @Matches(/^\+?[1-9]\d{6,14}$/, { message: "phonenumber must be a valid phone number with country code" })
    phonenumber?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(120)
    designation?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsInt()
    @Min(1960)
    @Max(2100)
    gradyear?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(120)
    addr?: string;

    @ApiPropertyOptional({ enum: Course })
    @IsOptional()
    @IsEnum(Course)
    course?: Course;
}
