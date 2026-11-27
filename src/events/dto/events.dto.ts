import { Events } from "@prisma/client";
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateActivityDto {
    @IsString()
    @IsNotEmpty()
    eventName: Events;

    @IsString()
    @IsNotEmpty()
    @MaxLength(600)
    about: string;

    @IsBoolean()
    @IsOptional()
    askSongPreference?: boolean;
}

export class JoinActivityDto {
    @IsString()
    @IsOptional()
    @MaxLength(120)
    songPreference?: string;
}

export class UpdateActivityDto {
    @IsString()
    @IsNotEmpty()
    @IsOptional()
    eventName?: Events;

    @IsString()
    @IsNotEmpty()
    @IsOptional()
    @MaxLength(600)
    about?: string;

    @IsBoolean()
    @IsOptional()
    askSongPreference?: boolean;
}

export class GetActivityDetailsDTO {
    @IsString()
    @IsNotEmpty()
    event: Events

    @IsString()
    @IsOptional()
    songDetails?: string

    @IsString()
    @IsOptional()
    topic?: string;

    @IsBoolean()
    @IsOptional()
    needKaroke?: boolean;
}

export class postAGallertPicDTO {
    @IsString()
    @IsNotEmpty()
    imageUrl: string
}

