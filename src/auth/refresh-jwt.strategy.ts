import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import 'dotenv/config';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { JwtPayload } from './interfaces/jwt.payload.interface';
import { extractRefreshToken } from './utils/extract-token.util';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
    Strategy,
    'jwt-refresh',
) {
    constructor(
        @InjectRepository(User)
        private userRepository: Repository<User>,
        private configService: ConfigService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromExtractors([
                (request: Request): string | null =>
                    extractRefreshToken(request),
            ]),
            secretOrKey: configService.get('jwt').publicKey,
            passReqToCallback: true,
            ignoreExpiration: true,
        });
    }

    async validate(req: Request, payload: JwtPayload): Promise<User> {
        const refreshToken = extractRefreshToken(req);
        if (!refreshToken) {
            throw new UnauthorizedException();
        }

        const user: User = await this.userRepository.findOne({
            where: { id: payload.id, refreshToken },
        });
        if (!user) throw new UnauthorizedException();
        return user;
    }
}
