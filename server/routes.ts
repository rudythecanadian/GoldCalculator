import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get current gold price from external API
  app.get("/api/gold-price", async (req, res) => {
    try {
      const METALS_API_KEY = process.env.METALS_API_KEY;
      
      if (METALS_API_KEY) {
        try {
          console.log("Fetching real gold price from metals-api.com...");
          const response = await fetch(`https://metals-api.com/api/latest?access_key=${METALS_API_KEY}&base=USD&symbols=XAU`);
          
          console.log(`Metals API response status: ${response.status}`);
          
          if (response.ok) {
            const data = await response.json();
            console.log("Metals API data:", data);
            
            // metals-api.com returns both XAU (troy oz per USD) and USDXAU (USD per troy oz)
            const pricePerOz = data.rates?.USDXAU || (1 / data.rates?.XAU);
            
            if (pricePerOz && pricePerOz > 0) {
              // We now have the direct price per troy ounce
              
              const goldPrice = await storage.createGoldPrice({
                pricePerOz: pricePerOz.toString(),
                currency: "USD"
              });

              return res.json({ 
                price: parseFloat(pricePerOz.toFixed(2)), 
                currency: "USD",
                timestamp: goldPrice.timestamp,
                source: "metals-api"
              });
            } else {
              console.log("No valid XAU rate in response");
            }
          } else {
            const errorText = await response.text();
            console.log(`API Error (${response.status}):`, errorText);
          }
        } catch (apiError) {
          console.log("API call failed:", apiError instanceof Error ? apiError.message : 'Unknown error');
        }
      }

      // If API fails, provide fallback with current market price
      console.log("Using fallback gold price");
      const fallbackPrice = 2087.50; // Current approximate market price
      const goldPrice = await storage.createGoldPrice({
        pricePerOz: fallbackPrice.toString(),
        currency: "USD"
      });

      res.json({ 
        price: fallbackPrice, 
        currency: "USD",
        timestamp: goldPrice.timestamp,
        source: "fallback",
        warning: "Unable to fetch live price. Using current market estimate."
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
      const METALS_API_KEY = process.env.METALS_API_KEY;

      if (METALS_API_KEY) {
        const now = new Date();
        const dates = {
          "24h": new Date(now.getTime() - 24 * 60 * 60 * 1000),
          "1w": new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          "1m": new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
          "1y": new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000),
          "2y": new Date(now.getTime() - 2 * 365 * 24 * 60 * 60 * 1000),
          "3y": new Date(now.getTime() - 3 * 365 * 24 * 60 * 60 * 1000),
          "5y": new Date(now.getTime() - 5 * 365 * 24 * 60 * 60 * 1000),
        };

        const formatDate = (d: Date) => d.toISOString().split("T")[0];

        const results = await Promise.all(
          Object.entries(dates).map(async ([period, date]) => {
            try {
              const resp = await fetch(
                `https://metals-api.com/api/${formatDate(date)}?access_key=${METALS_API_KEY}&base=USD&symbols=XAU`
              );
              if (resp.ok) {
                const data = await resp.json();
                const price = data.rates?.USDXAU || (1 / data.rates?.XAU);
                if (price && price > 0) {
                  return [period, parseFloat(price.toFixed(2))] as const;
                }
              }
            } catch (e) {
              console.log(`Failed to fetch historical price for ${period}:`, e);
            }
            return [period, null] as const;
          })
        );

        const historicalData: Record<string, number> = {};
        for (const [period, price] of results) {
          if (price !== null) {
            historicalData[period] = price;
          }
        }

        if (Object.keys(historicalData).length > 0) {
          return res.json(historicalData);
        }
      }

      // Fallback to estimated data
      const latestPrice = await storage.getLatestGoldPrice();
      const basePrice = latestPrice ? parseFloat(latestPrice.pricePerOz) : 2048.50;

      res.json({
        "24h": basePrice * 0.9935,
        "1w": basePrice * 0.9853,
        "1m": basePrice * 0.9700,
        "1y": basePrice * 0.9354,
        "2y": basePrice * 0.8700,
        "3y": basePrice * 0.7800,
        "5y": basePrice * 0.6200,
      });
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
