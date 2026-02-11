
import { OTPService } from './otpService';
import { pgDBService, db_tables } from '@helpers/dbUtils/dbService';
import { randomUUID } from 'crypto';
import { JWTHelper } from '@helpers/encodeUtils/jwtHelper';
import { config } from '@helpers/config';

export class UserService extends OTPService {
    readonly user_admin = pgDBService.getDBInstance(db_tables.user_admin);
    private readonly userAdminDB = pgDBService.getDBInstance(db_tables.user_admin_privileges);

    constructor() {
        super();
    }

    async listAllUsers() {
        const allUsers = await this.userOTPDB.getAll();
        return Object.keys(allUsers);
    }

    async isAdmin(username: string) {
        const isAdmin = await this.user_admin.get(username);
        return isAdmin || false;
    }

    async login(username: string, token: string) {
        // Call parent loginOTP to verify OTP and get a base token
        const originalAccessToken = await this.loginOTP(username, token);
        const decodeAccessToken = await this.verifyAccessToken(originalAccessToken);

        const isAdmin = await this.user_admin.get(username);
        const privileges = await this.getUserPrivileges(username);

        const modifiedAccessToken = {
            ...decodeAccessToken,
            isAdmin: isAdmin || false,
            privileges: privileges || {},
        };

        const accessToken = await this.jwtHelper.generateToken(
            modifiedAccessToken,
            Number(config.auth.JWT_EXPIRES_IN),
        );
        return accessToken;
    }

    async checkCurentUserIsAdmin(current_user: any) {
        if (!current_user?.username) {
            throw new Error('invalid user');
        }
        const isAdmin = await this.user_admin.get(current_user.username);
        if (!isAdmin) {
            throw new Error('permission denied');
        }
    }

    async updateUserAdminPrivileges(
        current_user: any,
        user_id: string,
        privileges: any,
    ) {
        await this.checkCurentUserIsAdmin(current_user);
        if (privileges) {
            await this.userAdminDB.merge(user_id, privileges);
        } else {
            await this.userAdminDB.delete(user_id);
        }
    }

    async getUserPrivileges(username: string) {
        return (await this.userAdminDB.get(username)) || {};
    }

    async updateUserPrivilegesByAdmin(username: string, privileges: any) {
        if (privileges) {
            await this.userAdminDB.merge(username, privileges);
        } else {
            await this.userAdminDB.delete(username);
        }
    }

    async getUserAdminPrivileges(current_user: any) {
        return (await this.userAdminDB.get(current_user.username)) || {};
    }

    async getAllUserAdminPrivileges(current_user: any) {
        await this.checkCurentUserIsAdmin(current_user);
        const result = await this.userAdminDB.getAll();
        return result;
    }

    async getAllUserPrivilegesByAdmin() {
        return await this.userAdminDB.getAll();
    }

    async updateUserAdmin(username: string, isAdmin: boolean) {
        await this.user_admin.put(username, isAdmin);
    }

    async generateQuantReadAccessToken(username: string) {
        const is_admin = await this.user_admin.get(username);
        if (!is_admin) {
            throw new Error('permission denied');
        }

        const secret = config.auth.JWT_SECRET;
        const scriptJwtHelper = new JWTHelper(secret);
        const now = Math.floor(Date.now() / 1000);

        const payload = {
            iss: 'quant-script-api',
            aud: 'trade-dashboard-backend',
            sub: username,
            type: 'user',
            role: 'viewer',
            scopes: ['scripts:read', 'logs:read'],
            iat: now,
            jti: randomUUID(),
        };

        const accessToken = scriptJwtHelper.generateToken(
            payload,
            3600, // 1 hour
        );
        return accessToken;
    }

    async generateQuantAccessToken(username: string, code: string) {
        const is_admin = await this.user_admin.get(username);
        if (!is_admin) {
            throw new Error('permission denied');
        }
        // Verify OTP again for this sensitive action
        // We can't use loginOTP because it returns a token, but we just want boolean verification logic.
        // However, loginOTP throws if invalid.
        await this.loginOTP(username, code);

        const secret = config.auth.JWT_SECRET;
        const scriptJwtHelper = new JWTHelper(secret);
        const now = Math.floor(Date.now() / 1000);

        const payload = {
            iss: 'quant-script-api',
            aud: 'trade-dashboard-backend',
            sub: username,
            type: 'user',
            role: 'operator',
            scopes: ['scripts:read', 'scripts:run', 'logs:read'],
            iat: now,
            jti: randomUUID(),
        };

        const accessToken = scriptJwtHelper.generateToken(
            payload,
            60, // 1 minute
        );
        return accessToken;
    }
}
