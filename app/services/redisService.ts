import Redis from 'ioredis';
import { decode } from 'msgpackr';
import { config } from '../helpers/config';

export class RedisService {
    public client: Redis;

    constructor() {
        this.client = new Redis(config.REDIS_URL, {
            retryStrategy(times) {
                const delay = Math.min(times * 50, 2000);
                return delay;
            },
            maxRetriesPerRequest: 3,
        });

        this.client.on('error', (err) => {
            console.error('Redis connection error:', err);
        });

        this.client.on('connect', () => {
            console.log('Successfully connected to Redis at:', config.REDIS_URL.split('@').pop());
        });
    }

    /**
     * Decode MsgPack data from Buffer
     */
    public decodeMsg(data: Buffer | null): any {
        if (!data) return null;
        try {
            return decode(data);
        } catch (error) {
            console.error('MsgPack decoding failed:', error);
            return null;
        }
    }

    /**
     * Standardize strategy key to trader-strategy-id:user-id format
     */
    public normalizeStrategyKey(key: string): string {
        if (key.startsWith('trader-')) return key;
        return `trader-${key}`;
    }

    /**
     * Get data from Redis, automatically decoding MsgPack if it's a Buffer
     */
    public async getData(key: string, latestOnly: boolean = true): Promise<any> {
        try {
            const type = await this.client.type(key);

            if (type === 'string') {
                const raw = await this.client.getBuffer(key);
                return this.decodeMsg(raw);
            } else if (type === 'list') {
                if (latestOnly) {
                    const raw = await this.client.lindex(key as any, -1);
                    return this.decodeMsg(raw as any);
                } else {
                    const rawList = await this.client.lrangeBuffer(key, 0, -1);
                    return rawList.map(item => this.decodeMsg(item)).filter(Boolean);
                }
            } else if (type === 'set') {
                const members = await this.client.smembersBuffer(key);
                return members.map(m => {
                    try {
                        // Some set members might be plain strings (like pos_id)
                        // Others might be msgpack encoded
                        return this.decodeMsg(m) || m.toString();
                    } catch {
                        return m.toString();
                    }
                });
            }

            return null;
        } catch (error) {
            console.error(`Failed to get Redis data for key ${key}:`, error);
            return null;
        }
    }

    /**
     * List all keys matching a pattern
     */
    public async getKeys(pattern: string): Promise<string[]> {
        return this.client.keys(pattern);
    }

    public async close() {
        await this.client.quit();
        console.log('Redis connection closed');
    }
}

export const redisService = new RedisService();
