import axios from 'axios';
import { randomUUID } from 'crypto';
import { config as appConfig } from '../helpers/config';
import { JWTHelper } from '../helpers/encodeUtils/jwtHelper';

export interface QuantNetwork {
    id: string;
    name: string;
    apiUrl: string;
    redisUrl: string;
    apiPrefix?: string;
}

export class QuantScriptService {
    private static instance: QuantScriptService;
    private networks: QuantNetwork[] = [];

    private constructor() {
        this.networks = (appConfig as any).QUANT_NETWORKS || [];
    }

    public static getInstance(): QuantScriptService {
        if (!QuantScriptService.instance) {
            QuantScriptService.instance = new QuantScriptService();
        }
        return QuantScriptService.instance;
    }

    public getNetworks(): { id: string; name: string }[] {
        return this.networks.map((n) => ({ id: n.id, name: n.name }));
    }

    public getNetworkById(id: string): QuantNetwork | undefined {
        return this.networks.find((n) => n.id === id);
    }

    private async generateToken(username: string): Promise<string> {
        const secret = process.env.SCRIPT_JWT_SECRET || appConfig.auth.JWT_SECRET;
        const scriptJwtHelper = new JWTHelper(secret);
        const now = Math.floor(Date.now() / 1000);

        const payload = {
            iss: 'quant-script-api',
            aud: 'trade-dashboard-backend',
            sub: username,
            type: 'user',
            role: 'operator',
            scopes: ['scripts:read', 'scripts:run', 'scripts:write', 'logs:read'],
            iat: now,
            jti: randomUUID(),
        };

        // 1 minute expiration for operations
        return scriptJwtHelper.generateToken(payload, 60);
    }

    public async proxyRequest(
        networkId: string,
        username: string,
        options: {
            method: 'GET' | 'POST';
            endpoint: string;
            data?: any;
            params?: any;
            headers?: any;
        }
    ) {
        const network = this.getNetworkById(networkId);
        if (!network) {
            throw new Error(`Network ${networkId} not found`);
        }

        const token = await this.generateToken(username);
        const baseUrl = network.apiUrl.replace(/\/$/, '');
        const prefix = network.apiPrefix ? (network.apiPrefix.startsWith('/') ? network.apiPrefix : `/${network.apiPrefix}`) : '';
        // Sanitize endpoint to prevent path traversal and protocol switching
        const sanitizedEndpoint = options.endpoint.replace(/\.\./g, '').replace(/^\/+/, '/');
        if (sanitizedEndpoint.includes('://') || sanitizedEndpoint.startsWith('//')) {
            throw new Error('Invalid endpoint: absolute URLs are not allowed');
        }
        const path = sanitizedEndpoint.startsWith('/') ? sanitizedEndpoint : `/${sanitizedEndpoint}`;
        const url = `${baseUrl}${prefix.replace(/\/$/, '')}${path}`;

        try {
            const response = await axios({
                method: options.method,
                url,
                headers: {
                    ...options.headers,
                    Authorization: `Bearer ${token}`,
                },
                data: options.data,
                params: options.params,
            });
            return response.data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const errorData = error.response?.data;
                let message = error.message;
                if (errorData && typeof errorData === 'object' && 'detail' in errorData) {
                    message = errorData.detail;
                    if (Array.isArray(message)) {
                        message = JSON.stringify(message);
                    }
                } else if (errorData) {
                    message = JSON.stringify(errorData);
                }
                throw new Error(message);
            }
            throw error;
        }
    }

    public async proxyMultipart(
        networkId: string,
        username: string,
        endpoint: string,
        parts: { name: string; data: Buffer; filename?: string; type?: string }[]
    ) {
        const network = this.getNetworkById(networkId);
        if (!network) {
            throw new Error(`Network ${networkId} not found`);
        }

        const boundary = `----trade-dashboard-multipart-${randomUUID()}`;
        const lineBreak = '\r\n';
        const bodyParts: Buffer[] = [];

        for (const part of parts) {
            bodyParts.push(Buffer.from(`--${boundary}${lineBreak}`));
            if (part.filename) {
                bodyParts.push(Buffer.from(`Content-Disposition: form-data; name="${part.name}"; filename="${part.filename}"${lineBreak}`));
                bodyParts.push(Buffer.from(`Content-Type: ${part.type || 'application/octet-stream'}${lineBreak}`));
            } else {
                bodyParts.push(Buffer.from(`Content-Disposition: form-data; name="${part.name}"${lineBreak}`));
            }
            bodyParts.push(Buffer.from(lineBreak));
            bodyParts.push(part.data);
            bodyParts.push(Buffer.from(lineBreak));
        }
        bodyParts.push(Buffer.from(`--${boundary}--${lineBreak}`));

        const body = Buffer.concat(bodyParts);
        const token = await this.generateToken(username);
        const baseUrl = network.apiUrl.replace(/\/$/, '');
        const prefix = network.apiPrefix ? (network.apiPrefix.startsWith('/') ? network.apiPrefix : `/${network.apiPrefix}`) : '';
        const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        const url = `${baseUrl}${prefix.replace(/\/$/, '')}${path}`;

        try {
            const response = await axios({
                method: 'POST',
                url,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': `multipart/form-data; boundary=${boundary}`,
                    'Content-Length': body.length,
                },
                data: body,
                maxBodyLength: Infinity,
                maxContentLength: Infinity,
            });
            return response.data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const errorData = error.response?.data;
                let message = error.message;
                if (errorData && typeof errorData === 'object' && 'detail' in errorData) {
                    message = errorData.detail;
                    if (Array.isArray(message)) {
                        message = JSON.stringify(message);
                    }
                } else if (errorData) {
                    message = JSON.stringify(errorData);
                }
                throw new Error(message);
            }
            throw error;
        }
    }
}

export const quantScriptService = QuantScriptService.getInstance();
