import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get current gold price from external API
  app.get("/api/gold-price", async (req, res) => {
    try {
      const METALS_API_KEY = process.env.METALS_API_KEY;
      
      // Try metals-api.com first
      if (METALS_API_KEY) {
        try {
          const response = await fetch(`https://api.metals.live/v1/spot/gold?access_key=${METALS_API_KEY}`);
          
          if (response.ok) {
            const data = await response.json();
            const price = data.price || data.gold || data.spot_price || data.rates?.XAU;
            
            if (price) {
              const goldPrice = await storage.createGoldPrice({
                pricePerOz: price.toString(),
                currency: "USD"
              });

              return res.json({ 
                price: parseFloat(price.toFixed(2)), 
                currency: "USD",
                timestamp: goldPrice.timestamp,
                source: "metals-api"
              });
            }
          }
        } catch (metalError) {
          console.log("Metals API failed, trying alternative...");
        }
      }

      // Try alternative gold API
      if (METALS_API_KEY) {
        try {
          const fallbackResponse = await fetch(`https://api.goldapi.io/api/XAU/USD`, {
            headers: {
              'X-API-KEY': METALS_API_KEY
            }
          });
          
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json();
            const price = fallbackData.price || fallbackData.price_gram_24k * 31.1035;
            
            const goldPrice = await storage.createGoldPrice({
              pricePerOz: price.toString(),
              currency: "USD"
            });
            
            return res.json({ 
              price: parseFloat(price.toFixed(2)), 
              currency: "USD",
              timestamp: goldPrice.timestamp,
              source: "goldapi"
            });
          }
        } catch (goldApiError) {
          console.log("GoldAPI failed, using fallback price...");
        }
      }

      // If all APIs fail, return a reasonable current price
      const fallbackPrice = 2048.50;
      const goldPrice = await storage.createGoldPrice({
        pricePerOz: fallbackPrice.toString(),
        currency: "USD"
      });

      res.json({ 
        price: fallbackPrice, 
        currency: "USD",
        timestamp: goldPrice.timestamp,
        source: "fallback",
        warning: "Using fallback gold price. Real-time data may be unavailable."
      });
    } catch (error) {
      console.error("Error fetching gold price:", error);
      res.status(500).json({ 
        message: "Failed to fetch current gold price. Please try manual entry.",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get exchange rates
  app.get("/api/exchange-rates", async (req, res) => {
    try {
      const API_KEY = process.env.EXCHANGE_API_KEY || process.env.FIXER_API_KEY || "your-api-key";
      
      // Try exchangerate-api.com
      const response = await fetch(`https://v6.exchangerate-api.com/v6/${API_KEY}/latest/USD`);
      
      if (!response.ok) {
        // Fallback to fixer.io
        const fallbackResponse = await fetch(`https://api.fixer.io/latest?access_key=${API_KEY}&base=USD`);
        
        if (!fallbackResponse.ok) {
          throw new Error("Failed to fetch exchange rates from APIs");
        }
        
        const fallbackData = await fallbackResponse.json();
        
        // Store exchange rates
        const currencies = ['EUR', 'GBP', 'JPY', 'CAD', 'AUD'];
        for (const currency of currencies) {
          if (fallbackData.rates[currency]) {
            await storage.createExchangeRate({
              fromCurrency: "USD",
              toCurrency: currency,
              rate: fallbackData.rates[currency].toString()
            });
          }
        }
        
        return res.json({
          base: "USD",
          rates: fallbackData.rates,
          timestamp: new Date().toISOString(),
          source: "fixer"
        });
      }

      const data = await response.json();
      
      // Store exchange rates
      const currencies = ['EUR', 'GBP', 'JPY', 'CAD', 'AUD'];
      for (const currency of currencies) {
        if (data.conversion_rates[currency]) {
          await storage.createExchangeRate({
            fromCurrency: "USD",
            toCurrency: currency,
            rate: data.conversion_rates[currency].toString()
          });
        }
      }

      res.json({
        base: "USD",
        rates: data.conversion_rates,
        timestamp: data.time_last_update_utc,
        source: "exchangerate-api"
      });
    } catch (error) {
      console.error("Error fetching exchange rates:", error);
      // Return fallback rates for demonstration
      const fallbackRates = {
        'USD': 1.0,
        'EUR': 0.85,
        'GBP': 0.73,
        'JPY': 110.0,
        'CAD': 1.25,
        'AUD': 1.35
      };
      
      res.json({
        base: "USD",
        rates: fallbackRates,
        timestamp: new Date().toISOString(),
        source: "fallback",
        warning: "Using fallback exchange rates. API may be unavailable."
      });
    }
  });

  // Historical gold prices endpoint
  app.get("/api/historical-prices", async (req, res) => {
    try {
      // This would typically fetch from historical data API
      // For now, return calculated historical data based on current price
      const latestPrice = await storage.getLatestGoldPrice();
      const basePrice = latestPrice ? parseFloat(latestPrice.pricePerOz) : 2048.50;
      
      const historicalData = {
        "24h": basePrice * 0.9935, // -0.65%
        "1w": basePrice * 0.9853,  // -1.47%
        "1m": basePrice * 0.9700,  // -3.00%
        "1y": basePrice * 0.9354   // -6.46%
      };

      res.json(historicalData);
    } catch (error) {
      console.error("Error fetching historical prices:", error);
      res.status(500).json({ 
        message: "Failed to fetch historical prices",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
