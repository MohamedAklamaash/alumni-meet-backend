import { HttpException, HttpStatus, Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthDtos, ResetPasswordDTO, UpdateUserDto, VerifyOTPDTO } from "./dto";
import * as argon from "argon2";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { Role } from "@prisma/client";
import { OtpService } from "../otp/otp.service";
import { MailService } from "../mail/mail.service";
import { SsoService } from "./sso.service";

const ROLE_RANK: Record<Role, number> = { USER: 0, STAFF: 1, SUPERUSER: 2 };

type TokenPayload = { userId: string; email: string; name: string; rollno: string; role: Role; isProfileCompleted: boolean };

@Injectable()
export class AuthService {
    constructor(
        private prisma: PrismaService,
        private jwt: JwtService,
        private config: ConfigService,
        private otp: OtpService,
        private mail: MailService,
        private sso: SsoService,
    ) { }

    private isAdminEmail(email: string): boolean {
        const admins = (this.config.get<string>("ADMIN_EMAILS") ?? "")
            .split(",")
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean);
        return admins.includes(email.trim().toLowerCase());
    }

    private async issueToken(user: { id: string; role: Role; isCompleted: boolean }, profile: { id: string; email: string; name: string; rollNumber: string | null }) {
        return this.signToken({
            userId: profile.id,
            email: profile.email,
            name: profile.name,
            rollno: profile.rollNumber ?? "null",
            role: user.role,
            isProfileCompleted: user.isCompleted,
        });
    }

    private async signToken(payload: TokenPayload): Promise<{ access_token: string; isProfileCompleted: boolean }> {
        const jwtSecret = this.config.getOrThrow<string>("JWT_SECRET");
        const token = await this.jwt.signAsync(
            { sub: payload.userId, email: payload.email, name: payload.name, rollno: payload.rollno, role: payload.role },
            { expiresIn: "7d", secret: jwtSecret },
        );
        return { access_token: token, isProfileCompleted: payload.isProfileCompleted };
    }

    private async sendOtp(scope: "verify" | "reset", email: string) {
        const code = await this.otp.issue(scope, email);
        await this.mail.enqueue({ type: "otp", to: email, code, purpose: scope });
    }

    async login(dto: { email: string; password: string }) {
        const [user, profile] = await Promise.all([
            this.prisma.user.findUnique({ where: { email: dto.email } }),
            this.prisma.profile.findUnique({ where: { email: dto.email } }),
        ]);

        if (!user || !profile) throw new UnauthorizedException("No user found");
        if (!profile.password) {
            throw new HttpException("This account uses single sign-on. Use the Continue with Google button.", 400);
        }
        if (!user.isOTPVerified) throw new HttpException("User is not OTP verified", 400);

        if (!(await argon.verify(profile.password, dto.password))) throw new UnauthorizedException("Incorrect password");
        return this.issueToken(user, profile);
    }

    async signup(dto: AuthDtos) {
        const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
        if (existing) throw new HttpException("User already exists", 400);

        const hashedPassword = await argon.hash(dto.password);
        const isAdmin = this.isAdminEmail(dto.email);

        const { profile } = await this.prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: { email: dto.email, isCompleted: isAdmin, isOTPVerified: false, role: isAdmin ? "SUPERUSER" : "USER" },
            });
            const profile = await tx.profile.create({
                data: { userId: user.id, name: dto.name, email: dto.email, password: hashedPassword },
            });
            return { user, profile };
        });

        await this.sendOtp("verify", dto.email);
        return {
            message: "OTP sent to email for verification",
            profile: { id: profile.id, name: profile.name, email: profile.email },
            isProfileCompleted: isAdmin,
        };
    }

    async resendVerificationOtp(email: string) {
        const user = await this.prisma.user.findUnique({ where: { email } });
        if (user && !user.isOTPVerified) {
            await this.sendOtp("verify", email);
            await this.prisma.user.update({ where: { email }, data: { needsManualVerification: false } });
        }
        return { message: "If that address is waiting for verification, a new code is on its way" };
    }

    async getUserDetails(email: string) {
        return this.prisma.user.findUnique({ where: { email } });
    }

    async verifyOTP(dto: VerifyOTPDTO) {
        const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
        const valid = user ? await this.otp.verify("verify", dto.email, dto.otp) : false;
        if (!user || !valid) throw new HttpException("Invalid OTP", 401);

        const [updated, profile] = await Promise.all([
            this.prisma.user.update({ where: { email: dto.email }, data: { isOTPVerified: true, needsManualVerification: false } }),
            this.prisma.profile.findUnique({ where: { email: dto.email } }),
        ]);
        if (!profile) throw new HttpException("Profile not found", 404);
        return this.issueToken(updated, profile);
    }

    async forgotPassword(email: string) {
        const user = await this.prisma.user.findUnique({ where: { email }, include: { profile: true } });
        if (user?.isOTPVerified && user.profile?.password) {
            await this.sendOtp("reset", email);
        }
        return { message: "If an account exists for that address, a reset code is on its way" };
    }

    async resetPassword(dto: ResetPasswordDTO) {
        const profile = await this.prisma.profile.findUnique({ where: { email: dto.email } });
        const valid = profile?.password ? await this.otp.verify("reset", dto.email, dto.otp) : false;
        if (!profile || !valid) throw new HttpException("Invalid OTP", 401);

        await this.prisma.profile.update({ where: { email: dto.email }, data: { password: await argon.hash(dto.newPassword) } });
        return { message: "Password updated successfully" };
    }

    async exchangeSsoToken(token: string) {
        const identity = await this.sso.verify(token);

        let user = await this.prisma.user.findUnique({ where: { keycloakId: identity.keycloakId }, include: { profile: true } });
        if (!user) {
            user = await this.prisma.user.findFirst({
                where: { email: { equals: identity.email, mode: "insensitive" } },
                include: { profile: true },
            });
            if (user) {
                user = await this.prisma.user.update({
                    where: { id: user.id },
                    data: { keycloakId: identity.keycloakId, isOTPVerified: true },
                    include: { profile: true },
                });
            }
        }

        const mapped = this.roleFor(identity);
        if (!user) {
            const created = await this.prisma.$transaction(async (tx) => {
                const u = await tx.user.create({
                    data: {
                        email: identity.email,
                        keycloakId: identity.keycloakId,
                        isOTPVerified: true,
                        isCompleted: mapped !== "USER",
                        role: mapped,
                    },
                });
                const profile = await tx.profile.create({ data: { userId: u.id, name: identity.name, email: identity.email, password: null } });
                return { ...u, profile };
            });
            user = created;
        } else if (ROLE_RANK[mapped] > ROLE_RANK[user.role]) {
            user = await this.prisma.user.update({ where: { id: user.id }, data: { role: mapped }, include: { profile: true } });
        }

        if (!user.profile) throw new HttpException("Profile not found", 404);
        return this.issueToken(user, user.profile);
    }

    private roleFor(identity: { email: string; roles: string[] }): Role {
        if (this.isAdminEmail(identity.email) || identity.roles.includes("alumni-admin")) return "SUPERUSER";
        if (identity.roles.includes("alumni-staff")) return "STAFF";
        return "USER";
    }

    async deleteUser(email: string) {
        const user = await this.prisma.user.findUnique({ where: { email } });
        if (!user) throw new HttpException("User not found", HttpStatus.NOT_FOUND);
        await this.prisma.profile.delete({ where: { email } });
        await this.prisma.user.delete({ where: { email } });
        return { message: "User deleted successfully" };
    }

    async updateUser(email: string, updateData: UpdateUserDto) {
        const profile = await this.prisma.profile.findFirst({ where: { email } });
        if (!profile) throw new HttpException("User not found", HttpStatus.NOT_FOUND);

        const updatedProfile = await this.prisma.profile.update({
            where: { id: profile.id },
            data: {
                name: updateData.name ?? profile.name,
                gender: updateData.gender ?? profile.gender,
                rollNumber: updateData.rollno ?? profile.rollNumber,
                phoneNumber: updateData.phonenumber ?? profile.phoneNumber,
                designation: updateData.designation ?? profile.designation,
                graduationYear: updateData.gradyear ?? profile.graduationYear,
                address: updateData.addr ?? profile.address,
                course: updateData.course ?? profile.course,
            },
        });
        return { updatedProfile };
    }

    async getAllUsres() {
        return this.prisma.user.findMany({
            select: {
                id: true,
                email: true,
                createdAt: true,
                isCompleted: true,
                foodPreference: true,
                profile: {
                    select: {
                        name: true,
                        gender: true,
                        rollNumber: true,
                        phoneNumber: true,
                        designation: true,
                        graduationYear: true,
                        address: true,
                        course: true,
                    },
                },
            },
            where: { role: "USER" },
        });
    }

    async getUsersNeedingManualVerification() {
        return this.prisma.user.findMany({
            where: { needsManualVerification: true },
            select: { email: true, createdAt: true, role: true },
        });
    }
}
