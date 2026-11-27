import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { SsoService } from "./sso.service";
import { JwtModule } from "@nestjs/jwt";
import { JWTStrategy } from "./strategy/jwt.strategy";
import { PrismaModule } from "src/prisma/prisma.module";
import { ConfigModule } from "@nestjs/config";

@Module({
    imports: [PrismaModule, JwtModule.register({}), ConfigModule],
    controllers: [AuthController],
    providers: [AuthService, SsoService, JWTStrategy],
})
export class AuthModule { }
