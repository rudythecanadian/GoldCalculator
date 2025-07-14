import { users, goldPrices, exchangeRates, type User, type InsertUser, type GoldPrice, type ExchangeRate, type InsertGoldPrice, type InsertExchangeRate } from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getLatestGoldPrice(): Promise<GoldPrice | undefined>;
  createGoldPrice(goldPrice: InsertGoldPrice): Promise<GoldPrice>;
  getExchangeRate(from: string, to: string): Promise<ExchangeRate | undefined>;
  createExchangeRate(exchangeRate: InsertExchangeRate): Promise<ExchangeRate>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private goldPrices: Map<number, GoldPrice>;
  private exchangeRates: Map<string, ExchangeRate>;
  private currentUserId: number;
  private currentGoldPriceId: number;
  private currentExchangeRateId: number;

  constructor() {
    this.users = new Map();
    this.goldPrices = new Map();
    this.exchangeRates = new Map();
    this.currentUserId = 1;
    this.currentGoldPriceId = 1;
    this.currentExchangeRateId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getLatestGoldPrice(): Promise<GoldPrice | undefined> {
    const prices = Array.from(this.goldPrices.values());
    return prices.length > 0 ? prices[prices.length - 1] : undefined;
  }

  async createGoldPrice(insertGoldPrice: InsertGoldPrice): Promise<GoldPrice> {
    const id = this.currentGoldPriceId++;
    const goldPrice: GoldPrice = {
      ...insertGoldPrice,
      id,
      timestamp: new Date(),
      currency: insertGoldPrice.currency || "USD",
    };
    this.goldPrices.set(id, goldPrice);
    return goldPrice;
  }

  async getExchangeRate(from: string, to: string): Promise<ExchangeRate | undefined> {
    const key = `${from}_${to}`;
    return this.exchangeRates.get(key);
  }

  async createExchangeRate(insertExchangeRate: InsertExchangeRate): Promise<ExchangeRate> {
    const id = this.currentExchangeRateId++;
    const exchangeRate: ExchangeRate = {
      ...insertExchangeRate,
      id,
      timestamp: new Date(),
    };
    const key = `${exchangeRate.fromCurrency}_${exchangeRate.toCurrency}`;
    this.exchangeRates.set(key, exchangeRate);
    return exchangeRate;
  }
}

export const storage = new MemStorage();
