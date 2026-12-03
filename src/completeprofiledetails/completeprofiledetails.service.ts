import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProfileCompleteDTO } from './dto';
import { FoodPreference, Gender } from '@prisma/client';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class CompleteprofiledetailsService {
    constructor(private readonly prisma: PrismaService, private readonly mail: MailService) { }

    async getMyProfile(email: string) {
        const user = await this.prisma.user.findUnique({ where: { email }, include: { profile: true } });
        if (!user || !user.profile) throw new HttpException("Profile not found", HttpStatus.NOT_FOUND);
        const { profile } = user;
        return {
            email: user.email,
            name: profile.name,
            role: user.role,
            isCompleted: user.isCompleted,
            registeredOn: user.createdAt,
            rollNumber: profile.rollNumber,
            phoneNumber: profile.phoneNumber,
            designation: profile.designation,
            graduationYear: profile.graduationYear,
            address: profile.address,
            course: profile.course,
            gender: profile.gender,
            foodPreference: user.foodPreference,
        };
    }

    async completeProfile(email: string, dto: ProfileCompleteDTO) {

        const usr = await this.prisma.user.findUnique({
            where: {
                email
            }
        })

        const profile = await this.prisma.profile.findUnique({
            where: {
                email
            }
        })

        if (!usr || !profile) {
            throw new HttpException(`No user with the mail id:${email} is found.`, HttpStatus.NOT_FOUND)
        }


        const keep = <T>(next: T | undefined | null | "", current: T | null) => (next === undefined || next === null || next === "" ? current : (next as T));

        const updated = await this.prisma.profile.update({
            where: { email },
            data: {
                gender: keep(dto.gender, profile.gender),
                address: keep(dto.addr?.trim(), profile.address),
                course: keep(dto.course, profile.course),
                designation: keep(dto.designation?.trim(), profile.designation),
                graduationYear: keep(dto.gradyear, profile.graduationYear),
                phoneNumber: keep(dto.phonenumber, profile.phoneNumber),
                rollNumber: dto.rollno === undefined ? profile.rollNumber : dto.rollno.trim() || null,
            },
        });

        const foodPreference = dto.foodPreference ?? usr.foodPreference;
        const complete = Boolean(
            updated.course && updated.graduationYear && updated.phoneNumber && updated.designation && updated.address && updated.gender && foodPreference,
        );

        const user = await this.prisma.user.update({
            where: { email },
            data: { foodPreference, isCompleted: complete },
        });

        if (complete && !usr.isCompleted) {
            await this.mail.enqueue({ type: "welcome", to: email, name: profile.name });
        }

        return { message: "Profile updated successfully", isProfileComplete: user.isCompleted }
    }

    async getFoodPrefernceCount() {
        const vegFoodCount = await this.prisma.user.count({
            where: {
                foodPreference: FoodPreference.Veg
            }
        })

        const nonvegFoodCount = await this.prisma.user.count({
            where: {
                foodPreference: FoodPreference.NonVeg
            }
        })

        return { vegFoodCount, nonvegFoodCount }
    }

    async getGenderBasedCount() {
        const maleCount = await this.prisma.profile.count({
            where: {
                gender: Gender.Male
            }
        })

        const femaleCount = await this.prisma.profile.count({
            where: {
                gender: Gender.Female
            }
        })

        const prefNotCount = await this.prisma.profile.count({
            where: {
                gender: Gender.PreferNotToSay
            }
        })

        return { maleCount, femaleCount, prefNotCount }

    }

    async getCountOfEachGradYear() {
        const gradYearCount = await this.prisma.profile.groupBy({
            by: ['graduationYear'],
            _count: {
                graduationYear: true
            }
        });
        return { gradYearCount }
    }



}
