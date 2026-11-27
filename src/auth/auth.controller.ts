import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Put, Req, UseGuards } from "@nestjs/common";
import { ApiBody, ApiResponse, ApiTags, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { AuthService } from "./auth.service";
import { AuthDtos, ForgotPasswordDTO, ResendOtpDTO, ResetPasswordDTO, SignInDTO, SsoExchangeDTO, VerifyOTPDTO } from "./dto";
import { JwtAuthGuard } from "./strategy";
import { UserDecorator } from "src/decorator";
import { Role } from "@prisma/client";
import { Throttle } from "@nestjs/throttler";
import { Roles, RolesGuard } from "src/guards";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Throttle({ default: { limit: 8, ttl: 60_000 } })
    @Post("signup")
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                email: { type: 'string', example: 'aklamaash17@gmail.com' },
                password: { type: 'string', example: 'Akla123%' },
                name: { type: 'string', example: 'Mohamed Aklamaash' }
            }
        }
    })
    @ApiResponse({
        status: 200,
        description: 'OTP verified successfully',
        schema: {
            example: {
                message: 'Verification OTP is sent',
            }
        }
    }) async signup(@Body() dto: AuthDtos) {
        return this.authService.signup(dto);
    }

    @Throttle({ default: { limit: 8, ttl: 60_000 } })
    @Post("signin")
    @HttpCode(HttpStatus.OK)
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                email: { type: 'string', example: 'aklamaash17@gmail.com' },
                password: { type: 'string', example: 'Akla123%' },
            }
        }
    })
    @ApiResponse({
        status: 200,
        description: 'SignIn',
        schema: {
            example: {
                message: 'Signin Successful',
                access_token: "64hexstring",
                isProfileCompleted: false
            }
        }
    })
    async signin(@Body() dto: SignInDTO) {
        return this.authService.login(dto);
    }

    @Throttle({ default: { limit: 8, ttl: 60_000 } })
    @Put("verifyotp")
    @HttpCode(HttpStatus.OK)
    @ApiBody({
        schema: {
            type: "object",
            properties: {
                email: { type: 'string', example: "aklamaash17@gmail.com" },
                otp: { type: "string", example: "1234" }
            }
        }
    })
    @ApiResponse({
        status: 200,
        description: 'VerifyOTP',
        schema: {
            example: {
                message: 'VerifyOTP Successful',
                access_token: "64hexstring",
                isProfileCompleted: false
            }
        }
    }) async verifyOtp(@Body() dto: VerifyOTPDTO) {
        return this.authService.verifyOTP(dto);
    }

    // @Put("updateProfile")
    // @HttpCode(HttpStatus.OK)
    // @UseGuards(JwtAuthGuard)
    // @HttpCode(HttpStatus.OK)
    // @ApiBearerAuth()
    // @ApiHeader({ name: 'Authorization', description: 'Bearer <token>' })
    // @ApiBody({
    //     schema: {
    //         type: 'object',
    //         properties: {
    //             email: { type: 'string', example: 'aklamaash17@gmail.com' },
    //             password: { type: 'string', example: 'Akla123%' },
    //             name: { type: 'string', example: 'Mohamed Aklamaash' }
    //         }
    //     }
    // })
    // @ApiResponse({
    //     status: 200,
    //     description: 'User is updated successfully',
    //     schema: {
    //         example: {
    //             message: 'Updaed Profile details will be sent ',
    //         }
    //     }
    // }) async updateProfile(@Body() dto, @UserDecorator() usr) {

    //     return this.authService.updateUser(usr.email, dto);
    // }

    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @Post("resend-otp")
    @HttpCode(HttpStatus.OK)
    async resendOtp(@Body() dto: ResendOtpDTO) {
        return this.authService.resendVerificationOtp(dto.email);
    }

    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @Post("forgot-password")
    @HttpCode(HttpStatus.OK)
    async forgotPassword(@Body() dto: ForgotPasswordDTO) {
        return this.authService.forgotPassword(dto.email);
    }

    @Throttle({ default: { limit: 8, ttl: 60_000 } })
    @Post("reset-password")
    @HttpCode(HttpStatus.OK)
    async resetPassword(@Body() dto: ResetPasswordDTO) {
        return this.authService.resetPassword(dto);
    }

    @Throttle({ default: { limit: 10, ttl: 60_000 } })
    @Post("sso/exchange")
    @HttpCode(HttpStatus.OK)
    async ssoExchange(@Body() dto: SsoExchangeDTO) {
        return this.authService.exchangeSsoToken(dto.token);
    }

    @Delete("deleteProfile")
    @HttpCode(HttpStatus.OK)
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                email: { type: 'string', example: 'example@gmail.com' },
            }
        }
    })
    @UseGuards(JwtAuthGuard)
    @HttpCode(HttpStatus.OK)
    @ApiBearerAuth()
    @ApiHeader({ name: 'Authorization', description: 'Bearer <token>' })
    @ApiResponse({
        status: 200,
        description: 'Delete Profile',
        schema: {
            example: {
                message: 'User deleted Successfully ',
            }
        }
    }) async deleteProfile(@UserDecorator() usr) {
        return this.authService.deleteUser(usr.email); // also delete the access token in the frontend
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.STAFF, Role.SUPERUSER)
    @Get("allusers")
    async getAllUsers() {
        return this.authService.getAllUsres()
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.STAFF, Role.SUPERUSER)
    @Get("needs-attention")
    async needsAttention() {
        return this.authService.getUsersNeedingManualVerification();
    }

    @Get("me")
    @UseGuards(JwtAuthGuard)
    @HttpCode(HttpStatus.OK)
    @ApiBearerAuth()
    @ApiHeader({ name: 'Authorization', description: 'Bearer <token>' })
    @ApiResponse({
        status: 200,
        description: 'Current user data',
        schema: {
            example: {
                user: {
                    sub: '1d24cb22-3af5-47e3-847e-77b8d7fc1e5c',
                    email: 'aklamaash17@gmail.com',
                    name: 'Mohamed Aklamaash',
                    rollno: '21MDS001',
                    role: 'USER',
                    iat: 1742034845,
                    exp: 1742639645,
                    isProfileComplete: true
                }
            }
        }
    }) async getCurrUser(@UserDecorator() usr) {
        const u = await this.authService.getUserDetails(usr.email)
        usr.isProfileCompleted = u?.isCompleted
        return { user: usr };
    }
}
