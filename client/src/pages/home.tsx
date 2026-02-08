import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { Coins, TrendingUp, Calculator, BarChart3, History, Info, Globe, Edit, ArrowRight, ArrowLeft, ArrowUp, Smartphone, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useCapacitor } from "@/hooks/use-capacitor";

const GRAMS_PER_TROY_OZ = 31.1035;

type ConversionMode = 'goldToCurrency' | 'currencyToGold';
type PriceSource = 'current' | 'manual';

interface GoldPriceData {
  price: number;
  currency: string;
  timestamp: string;
  source: string;
}

interface ExchangeRateData {
  base: string;
  rates: Record<string, number>;
  timestamp: string;
  source: string;
  warning?: string;
}

interface HistoricalData {
  "24h": number;
  "1w": number;
  "1m": number;
  "1y": number;
  "2y": number;
  "3y": number;
  "5y": number;
}

export default function Home() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { isNative, deviceInfo, triggerSuccessHaptic, triggerErrorHaptic } = useCapacitor();
  const [conversionMode, setConversionMode] = useState<ConversionMode>('goldToCurrency');
  const [priceSource, setPriceSource] = useState<PriceSource>('current');
  const [goldPrice, setGoldPrice] = useState<number>(2048.50);
  const [goldPriceInput, setGoldPriceInput] = useState<string>('2048.50');
  const [goldAmount, setGoldAmount] = useState<string>('1');
  const [goldUnit, setGoldUnit] = useState<'oz' | 'g'>('g');
  const [goldPurity, setGoldPurity] = useState<string>('80');
  const [currencyAmount, setCurrencyAmount] = useState<string>('3000');
  const [selectedCurrency, setSelectedCurrency] = useState<string>('USD');

  // Fetch current gold price
  const { data: goldPriceData, isLoading: isLoadingGoldPrice, error: goldPriceError } = useQuery<GoldPriceData>({
    queryKey: ['/api/gold-price'],
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  // Fetch exchange rates
  const { data: exchangeRateData, isLoading: isLoadingExchangeRates } = useQuery<ExchangeRateData>({
    queryKey: ['/api/exchange-rates'],
    refetchInterval: 15 * 60 * 1000, // Refetch every 15 minutes
  });

  // Fetch historical prices
  const { data: historicalData } = useQuery<HistoricalData>({
    queryKey: ['/api/historical-prices'],
    refetchInterval: 60 * 60 * 1000, // Refetch every hour
  });

  // Update gold price when API data is fetched
  useEffect(() => {
    if (goldPriceData && priceSource === 'current') {
      setGoldPrice(goldPriceData.price);
      setGoldPriceInput(goldPriceData.price.toString());
    }
  }, [goldPriceData, priceSource]);

  // Show error toast if gold price fetch fails
  useEffect(() => {
    if (goldPriceError) {
      toast({
        variant: "destructive",
        title: "Failed to fetch gold price",
        description: "Please try manual entry or check your internet connection.",
      });
    }
  }, [goldPriceError, toast]);

  const getExchangeRate = (currency: string): number => {
    if (!exchangeRateData || currency === 'USD') return 1;
    return exchangeRateData.rates[currency] || 1;
  };

  const calculateGoldToCurrency = () => {
    const amount = parseFloat(goldAmount) || 0;
    const purity = parseFloat(goldPurity) || 100;
    let goldInOz = amount;
    
    if (goldUnit === 'g') {
      goldInOz = amount / GRAMS_PER_TROY_OZ;
    }
    
    // Apply purity percentage to get actual pure gold content
    const pureGoldInOz = goldInOz * (purity / 100);
    
    const usdValue = pureGoldInOz * goldPrice;
    const exchangeRate = getExchangeRate(selectedCurrency);
    const finalValue = usdValue * exchangeRate;
    
    return {
      value: finalValue,
      goldInOz,
      pureGoldInOz,
      usdValue,
      exchangeRate,
      purity,
    };
  };

  const calculateCurrencyToGold = () => {
    const amount = parseFloat(currencyAmount) || 0;
    const purity = parseFloat(goldPurity) || 100;
    const exchangeRate = getExchangeRate(selectedCurrency);
    const usdValue = amount / exchangeRate;
    const pureGoldInOz = usdValue / goldPrice;
    
    // Calculate raw gold needed to get this amount of pure gold
    const rawGoldInOz = pureGoldInOz / (purity / 100);
    
    return {
      value: rawGoldInOz,
      pureGoldInOz,
      goldInGrams: rawGoldInOz * GRAMS_PER_TROY_OZ,
      pureGoldInGrams: pureGoldInOz * GRAMS_PER_TROY_OZ,
      usdValue,
      exchangeRate,
      purity,
    };
  };

  const result = conversionMode === 'goldToCurrency' ? calculateGoldToCurrency() : calculateCurrencyToGold();

  // Safe math evaluation function
  const evaluateExpression = (expression: string): number | null => {
    try {
      // Remove spaces and validate the expression contains only safe characters
      const cleanExpr = expression.replace(/\s/g, '');
      
      // Only allow numbers, decimal points, and basic operators
      if (!/^[0-9+\-*/.()]+$/.test(cleanExpr)) {
        return null;
      }
      
      // Prevent dangerous patterns
      if (cleanExpr.includes('..') || cleanExpr.includes('//')) {
        return null;
      }
      
      // Use Function constructor for safe evaluation (more secure than eval)
      const result = new Function('return ' + cleanExpr)();
      
      return typeof result === 'number' && isFinite(result) ? result : null;
    } catch {
      return null;
    }
  };

  const handleGoldAmountChange = (value: string) => {
    setGoldAmount(value);
    
    // Try to evaluate as math expression on blur or when it looks like a complete expression
    if (value.includes('+') || value.includes('-') || value.includes('*') || value.includes('/')) {
      const evaluated = evaluateExpression(value);
      if (evaluated !== null) {
        // Show the calculated result in a subtle way
        toast({
          title: "Math Result",
          description: `${value} = ${evaluated}`,
          duration: 2000,
        });
      }
    }
  };

  const handleCurrencyAmountChange = (value: string) => {
    setCurrencyAmount(value);
    
    // Try to evaluate as math expression
    if (value.includes('+') || value.includes('-') || value.includes('*') || value.includes('/')) {
      const evaluated = evaluateExpression(value);
      if (evaluated !== null) {
        toast({
          title: "Math Result",
          description: `${value} = ${evaluated.toFixed(2)}`,
          duration: 2000,
        });
      }
    }
  };

  const handleGoldPriceChange = (value: string) => {
    setGoldPriceInput(value);
    
    // Try to evaluate as math expression for manual entry
    if (priceSource === 'manual' && (value.includes('+') || value.includes('-') || value.includes('*') || value.includes('/'))) {
      const evaluated = evaluateExpression(value);
      if (evaluated !== null) {
        toast({
          title: "Math Result",
          description: `${value} = $${evaluated.toFixed(2)}`,
          duration: 2000,
        });
      }
    }
    
    // Try to parse as number for immediate updates
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setGoldPrice(numValue);
    }
  };

  const handleGoldPriceBlur = (value: string) => {
    if (priceSource === 'manual') {
      const evaluated = evaluateExpression(value);
      if (evaluated !== null) {
        setGoldPrice(evaluated);
        setGoldPriceInput(evaluated.toString());
        triggerSuccessHaptic();
      }
    }
  };

  const handleInputBlur = (inputType: 'gold' | 'currency', value: string) => {
    const evaluated = evaluateExpression(value);
    if (evaluated !== null) {
      if (inputType === 'gold') {
        setGoldAmount(evaluated.toString());
      } else {
        setCurrencyAmount(evaluated.toString());
      }
      triggerSuccessHaptic();
    }
  };

  const setQuickAmount = (amount: number) => {
    if (conversionMode === 'goldToCurrency') {
      setGoldAmount(amount.toString());
    } else {
      setCurrencyAmount((amount * 1000).toString());
    }
    triggerSuccessHaptic();
  };

  const formatCurrency = (value: number, currency: string = 'USD') => {
    const symbols: Record<string, string> = {
      'USD': '$', 'EUR': '€', 'GBP': '£', 'JPY': '¥', 'CAD': 'C$', 'AUD': 'A$',
      'CHF': 'CHF ', 'CNY': '¥', 'INR': '₹', 'KRW': '₩', 'SGD': 'S$', 'HKD': 'HK$',
      'NZD': 'NZ$', 'SEK': 'SEK ', 'NOK': 'NOK ', 'DKK': 'DKK ', 'PLN': 'PLN ',
      'CZK': 'CZK ', 'HUF': 'HUF ', 'RON': 'RON ', 'BGN': 'BGN ', 'HRK': 'HRK ',
      'RUB': '₽', 'TRY': '₺', 'BRL': 'R$', 'MXN': 'MX$', 'ARS': 'AR$', 'CLP': 'CL$',
      'COP': 'CO$', 'PEN': 'PEN ', 'ZAR': 'ZAR ', 'EGP': 'EGP ', 'NGN': '₦',
      'MAD': 'MAD ', 'THB': '฿', 'MYR': 'MYR ', 'IDR': 'IDR ', 'PHP': '₱',
      'VND': '₫', 'AED': 'AED ', 'SAR': 'SAR ', 'QAR': 'QAR ', 'KWD': 'KWD ',
      'BHD': 'BHD ', 'OMR': 'OMR ', 'JOD': 'JOD ', 'LBP': 'LBP ', 'ILS': '₪'
    };
    
    const symbol = symbols[currency] || `${currency} `;
    const decimals = ['JPY', 'KRW', 'VND', 'IDR'].includes(currency) ? 0 : 2;
    return `${symbol}${value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  };

  const formatPercentage = (current: number, previous: number) => {
    const change = ((current - previous) / previous) * 100;
    return {
      value: Math.abs(change).toFixed(2),
      isPositive: change > 0,
    };
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950 font-sans">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-slate-200 dark:border-gray-800">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center">
                <Coins className="text-white text-lg" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-gray-100">Gold Calculator</h1>
                <p className="text-sm text-slate-600 dark:text-gray-400 dark:text-gray-400">Convert between gold weight and currency values</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="rounded-full"
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              </Button>
            <div className="text-right">
              <div className="flex items-center justify-end gap-2 mb-1">
                <p className="text-sm text-slate-600 dark:text-gray-400 dark:text-gray-400">Current Gold Price</p>
                {isNative && (
                  <div className="flex items-center gap-1 bg-amber-100 dark:bg-amber-900 px-2 py-1 rounded-full">
                    <Smartphone className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">Native App</span>
                  </div>
                )}
              </div>
              {isLoadingGoldPrice ? (
                <div className="w-24 h-6 bg-slate-200 dark:bg-gray-700 animate-pulse rounded"></div>
              ) : (
                <>
                  <p className="text-lg font-semibold text-slate-900 dark:text-gray-100">
                    {formatCurrency(goldPrice)}/oz
                  </p>
                  <p className="text-xs text-slate-500 dark:text-gray-500">
                    {goldPriceData ? `Updated ${new Date(goldPriceData.timestamp).toLocaleTimeString()} ago` : 'Manual entry'}
                  </p>
                </>
              )}
            </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Gold Price Input */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="text-amber-600 dark:text-amber-400 mr-2" />
              Gold Price Source
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Label className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">Price Source</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={priceSource === 'current' ? 'default' : 'outline'}
                    onClick={() => setPriceSource('current')}
                    className="flex items-center justify-center"
                    disabled={isLoadingGoldPrice}
                  >
                    <Globe className="mr-2 h-4 w-4" />
                    Current Price
                  </Button>
                  <Button
                    variant={priceSource === 'manual' ? 'default' : 'outline'}
                    onClick={() => setPriceSource('manual')}
                    className="flex items-center justify-center"
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Manual Entry
                  </Button>
                </div>
              </div>
              
              <div className="flex-1">
                <Label htmlFor="goldPrice" className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                  Gold Price (USD/Troy Oz)
                </Label>
                {priceSource === 'manual' && (
                  <p className="text-xs text-slate-500 dark:text-gray-500 mb-2">
                    Enter number or math expression (e.g., 3350, 3000+350, 3400-50)
                  </p>
                )}
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
                  <Input
                    id="goldPrice"
                    type="text"
                    value={goldPriceInput}
                    onChange={(e) => handleGoldPriceChange(e.target.value)}
                    onBlur={(e) => handleGoldPriceBlur(e.target.value)}
                    className="pl-8 text-lg font-medium"
                    placeholder="2048.50 or 2000+48.50"
                    disabled={priceSource === 'current'}
                  />
                </div>
              </div>
            </div>
            
            {exchangeRateData?.warning && (
              <Alert className="mt-4">
                <Info className="h-4 w-4" />
                <AlertDescription>{exchangeRateData.warning}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Conversion Mode Toggle */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calculator className="text-amber-600 dark:text-amber-400 mr-2" />
              Conversion Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                variant={conversionMode === 'goldToCurrency' ? 'default' : 'outline'}
                onClick={() => setConversionMode('goldToCurrency')}
                className="p-4 h-auto flex-col items-start text-left"
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <h3 className="font-semibold">Gold → Currency</h3>
                  <ArrowRight className="h-4 w-4" />
                </div>
                <p className="text-sm opacity-70">Enter gold amount, get currency value</p>
              </Button>
              
              <Button
                variant={conversionMode === 'currencyToGold' ? 'default' : 'outline'}
                onClick={() => setConversionMode('currencyToGold')}
                className="p-4 h-auto flex-col items-start text-left"
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <h3 className="font-semibold">Currency → Gold</h3>
                  <ArrowLeft className="h-4 w-4" />
                </div>
                <p className="text-sm opacity-70">Enter currency amount, get gold quantity</p>
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="text-amber-600 dark:text-amber-400 mr-2" />
                Input
              </CardTitle>
            </CardHeader>
            <CardContent>
              {conversionMode === 'goldToCurrency' ? (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="goldAmount" className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                      Gold Amount
                    </Label>
                    <p className="text-xs text-slate-500 dark:text-gray-500 mb-2">
                      Enter number or math expression (e.g., 1.5, 1+0.5, 2*0.75)
                    </p>
                    <div className="flex">
                      <Input
                        id="goldAmount"
                        type="text"
                        value={goldAmount}
                        onChange={(e) => handleGoldAmountChange(e.target.value)}
                        onBlur={(e) => handleInputBlur('gold', e.target.value)}
                        className="rounded-r-none text-lg font-medium"
                        placeholder="1.5 or 1+0.5"
                      />
                      <Select value={goldUnit} onValueChange={(value: 'oz' | 'g') => setGoldUnit(value)}>
                        <SelectTrigger className="w-32 rounded-l-none border-l-0">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="oz">Troy Oz</SelectItem>
                          <SelectItem value="g">Grams</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="goldPurity" className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                      Gold Purity (%)
                    </Label>
                    <div className="flex">
                      <Input
                        id="goldPurity"
                        type="number"
                        value={goldPurity}
                        onChange={(e) => setGoldPurity(e.target.value)}
                        className="rounded-r-none text-lg font-medium"
                        placeholder="100"
                        min="1"
                        max="100"
                        step="0.1"
                      />
                      <div className="bg-slate-100 dark:bg-gray-800 border border-l-0 rounded-r-md px-3 flex items-center text-sm text-slate-600 dark:text-gray-400 dark:text-gray-400 border-input">
                        %
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-gray-500 mt-1">
                      Pure gold = 100%, 24k = 100%, 22k = 91.7%, 18k = 75%, 14k = 58.3%
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                      Convert to Currency
                    </Label>
                    <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD - US Dollar $</SelectItem>
                        <SelectItem value="EUR">EUR - Euro €</SelectItem>
                        <SelectItem value="GBP">GBP - British Pound £</SelectItem>
                        <SelectItem value="JPY">JPY - Japanese Yen ¥</SelectItem>
                        <SelectItem value="CAD">CAD - Canadian Dollar $</SelectItem>
                        <SelectItem value="AUD">AUD - Australian Dollar $</SelectItem>
                        <SelectItem value="CHF">CHF - Swiss Franc</SelectItem>
                        <SelectItem value="CNY">CNY - Chinese Yuan ¥</SelectItem>
                        <SelectItem value="INR">INR - Indian Rupee ₹</SelectItem>
                        <SelectItem value="KRW">KRW - South Korean Won ₩</SelectItem>
                        <SelectItem value="SGD">SGD - Singapore Dollar $</SelectItem>
                        <SelectItem value="HKD">HKD - Hong Kong Dollar $</SelectItem>
                        <SelectItem value="NZD">NZD - New Zealand Dollar $</SelectItem>
                        <SelectItem value="SEK">SEK - Swedish Krona</SelectItem>
                        <SelectItem value="NOK">NOK - Norwegian Krone</SelectItem>
                        <SelectItem value="DKK">DKK - Danish Krone</SelectItem>
                        <SelectItem value="PLN">PLN - Polish Złoty</SelectItem>
                        <SelectItem value="CZK">CZK - Czech Koruna</SelectItem>
                        <SelectItem value="HUF">HUF - Hungarian Forint</SelectItem>
                        <SelectItem value="RON">RON - Romanian Leu</SelectItem>
                        <SelectItem value="BGN">BGN - Bulgarian Lev</SelectItem>
                        <SelectItem value="HRK">HRK - Croatian Kuna</SelectItem>
                        <SelectItem value="RUB">RUB - Russian Ruble ₽</SelectItem>
                        <SelectItem value="TRY">TRY - Turkish Lira ₺</SelectItem>
                        <SelectItem value="BRL">BRL - Brazilian Real R$</SelectItem>
                        <SelectItem value="MXN">MXN - Mexican Peso $</SelectItem>
                        <SelectItem value="ARS">ARS - Argentine Peso $</SelectItem>
                        <SelectItem value="CLP">CLP - Chilean Peso $</SelectItem>
                        <SelectItem value="COP">COP - Colombian Peso $</SelectItem>
                        <SelectItem value="PEN">PEN - Peruvian Sol</SelectItem>
                        <SelectItem value="ZAR">ZAR - South African Rand</SelectItem>
                        <SelectItem value="EGP">EGP - Egyptian Pound</SelectItem>
                        <SelectItem value="NGN">NGN - Nigerian Naira ₦</SelectItem>
                        <SelectItem value="MAD">MAD - Moroccan Dirham</SelectItem>
                        <SelectItem value="THB">THB - Thai Baht ฿</SelectItem>
                        <SelectItem value="MYR">MYR - Malaysian Ringgit</SelectItem>
                        <SelectItem value="IDR">IDR - Indonesian Rupiah</SelectItem>
                        <SelectItem value="PHP">PHP - Philippine Peso ₱</SelectItem>
                        <SelectItem value="VND">VND - Vietnamese Dong ₫</SelectItem>
                        <SelectItem value="AED">AED - UAE Dirham</SelectItem>
                        <SelectItem value="SAR">SAR - Saudi Riyal</SelectItem>
                        <SelectItem value="QAR">QAR - Qatari Riyal</SelectItem>
                        <SelectItem value="KWD">KWD - Kuwaiti Dinar</SelectItem>
                        <SelectItem value="BHD">BHD - Bahraini Dinar</SelectItem>
                        <SelectItem value="OMR">OMR - Omani Rial</SelectItem>
                        <SelectItem value="JOD">JOD - Jordanian Dinar</SelectItem>
                        <SelectItem value="LBP">LBP - Lebanese Pound</SelectItem>
                        <SelectItem value="ILS">ILS - Israeli Shekel ₪</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="currencyAmount" className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                      Currency Amount
                    </Label>
                    <p className="text-xs text-slate-500 dark:text-gray-500 mb-2">
                      Enter number or math expression (e.g., 3000, 2500+500, 1000*3)
                    </p>
                    <div className="flex">
                      <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                        <SelectTrigger className="w-32 rounded-r-none">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">USD $</SelectItem>
                          <SelectItem value="EUR">EUR €</SelectItem>
                          <SelectItem value="GBP">GBP £</SelectItem>
                          <SelectItem value="JPY">JPY ¥</SelectItem>
                          <SelectItem value="CAD">CAD $</SelectItem>
                          <SelectItem value="AUD">AUD $</SelectItem>
                          <SelectItem value="CHF">CHF</SelectItem>
                          <SelectItem value="CNY">CNY ¥</SelectItem>
                          <SelectItem value="INR">INR ₹</SelectItem>
                          <SelectItem value="KRW">KRW ₩</SelectItem>
                          <SelectItem value="SGD">SGD $</SelectItem>
                          <SelectItem value="HKD">HKD $</SelectItem>
                          <SelectItem value="NZD">NZD $</SelectItem>
                          <SelectItem value="SEK">SEK</SelectItem>
                          <SelectItem value="NOK">NOK</SelectItem>
                          <SelectItem value="DKK">DKK</SelectItem>
                          <SelectItem value="PLN">PLN</SelectItem>
                          <SelectItem value="CZK">CZK</SelectItem>
                          <SelectItem value="HUF">HUF</SelectItem>
                          <SelectItem value="RON">RON</SelectItem>
                          <SelectItem value="BGN">BGN</SelectItem>
                          <SelectItem value="HRK">HRK</SelectItem>
                          <SelectItem value="RUB">RUB ₽</SelectItem>
                          <SelectItem value="TRY">TRY ₺</SelectItem>
                          <SelectItem value="BRL">BRL R$</SelectItem>
                          <SelectItem value="MXN">MXN $</SelectItem>
                          <SelectItem value="ARS">ARS $</SelectItem>
                          <SelectItem value="CLP">CLP $</SelectItem>
                          <SelectItem value="COP">COP $</SelectItem>
                          <SelectItem value="PEN">PEN</SelectItem>
                          <SelectItem value="ZAR">ZAR</SelectItem>
                          <SelectItem value="EGP">EGP</SelectItem>
                          <SelectItem value="NGN">NGN ₦</SelectItem>
                          <SelectItem value="MAD">MAD</SelectItem>
                          <SelectItem value="THB">THB ฿</SelectItem>
                          <SelectItem value="MYR">MYR</SelectItem>
                          <SelectItem value="IDR">IDR</SelectItem>
                          <SelectItem value="PHP">PHP ₱</SelectItem>
                          <SelectItem value="VND">VND ₫</SelectItem>
                          <SelectItem value="AED">AED</SelectItem>
                          <SelectItem value="SAR">SAR</SelectItem>
                          <SelectItem value="QAR">QAR</SelectItem>
                          <SelectItem value="KWD">KWD</SelectItem>
                          <SelectItem value="BHD">BHD</SelectItem>
                          <SelectItem value="OMR">OMR</SelectItem>
                          <SelectItem value="JOD">JOD</SelectItem>
                          <SelectItem value="LBP">LBP</SelectItem>
                          <SelectItem value="ILS">ILS ₪</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        id="currencyAmount"
                        type="text"
                        value={currencyAmount}
                        onChange={(e) => handleCurrencyAmountChange(e.target.value)}
                        onBlur={(e) => handleInputBlur('currency', e.target.value)}
                        className="rounded-l-none border-l-0 text-lg font-medium"
                        placeholder="3000 or 2500+500"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="goldPurityCurrency" className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">
                      Gold Purity (%)
                    </Label>
                    <div className="flex">
                      <Input
                        id="goldPurityCurrency"
                        type="number"
                        value={goldPurity}
                        onChange={(e) => setGoldPurity(e.target.value)}
                        className="rounded-r-none text-lg font-medium"
                        placeholder="100"
                        min="1"
                        max="100"
                        step="0.1"
                      />
                      <div className="bg-slate-100 dark:bg-gray-800 border border-l-0 rounded-r-md px-3 flex items-center text-sm text-slate-600 dark:text-gray-400 dark:text-gray-400 border-input">
                        %
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-gray-500 mt-1">
                      Shows amount of raw gold needed at this purity level
                    </p>
                  </div>
                </div>
              )}

              {/* Quick Amount Buttons */}
              <div className="mt-4">
                <p className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">Quick amounts:</p>
                <div className="grid grid-cols-4 gap-2">
                  {[0.5, 1, 5, 10].map((amount) => (
                    <Button
                      key={amount}
                      variant="secondary"
                      size="sm"
                      onClick={() => setQuickAmount(amount)}
                      className="text-sm"
                    >
                      {amount}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Quick Purity Buttons */}
              <div className="mt-4">
                <p className="text-sm font-medium text-slate-700 dark:text-gray-300 mb-2">Common purity levels:</p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: "24k", value: "100" },
                    { label: "22k", value: "91.7" },
                    { label: "18k", value: "75" },
                    { label: "14k", value: "58.3" }
                  ].map((purity) => (
                    <Button
                      key={purity.value}
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setGoldPurity(purity.value);
                        triggerSuccessHaptic();
                      }}
                      className={`text-sm ${goldPurity === purity.value ? 'bg-amber-100 border-amber-400 dark:bg-amber-900 dark:border-amber-600' : ''}`}
                    >
                      {purity.label}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Result Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="text-amber-600 dark:text-amber-400 mr-2" />
                Result
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Result Display */}
              <div className="bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-950 dark:to-yellow-950 rounded-xl p-6 mb-4">
                <div className="text-center">
                  <p className="text-sm text-slate-600 dark:text-gray-400 dark:text-gray-400 mb-1">Converted Value</p>
                  {conversionMode === 'goldToCurrency' ? (
                    <>
                      <p className="text-3xl font-bold text-slate-900 dark:text-gray-100">
                        {formatCurrency(result.value, selectedCurrency)}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-gray-500 mt-1">{selectedCurrency}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-3xl font-bold text-slate-900 dark:text-gray-100">
                        {result.value.toFixed(4)}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-gray-500 mt-1">Troy Oz</p>
                    </>
                  )}
                </div>
              </div>

              {/* Breakdown */}
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-gray-800">
                  <span className="text-sm text-slate-600 dark:text-gray-400">Gold Purity:</span>
                  <span className="font-medium text-slate-900 dark:text-gray-100">{goldPurity}%</span>
                </div>
                
                {conversionMode === 'goldToCurrency' ? (
                  <>
                    <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-gray-800">
                      <span className="text-sm text-slate-600 dark:text-gray-400">Raw Gold Amount:</span>
                      <span className="font-medium text-slate-900 dark:text-gray-100">
                        {goldAmount} {goldUnit === 'oz' ? 'Troy Oz' : 'Grams'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-gray-800">
                      <span className="text-sm text-slate-600 dark:text-gray-400">Pure Gold Content:</span>
                      <span className="font-medium text-green-700 dark:text-green-400">
                        {(result as any).pureGoldInOz?.toFixed(4)} Troy Oz ({((result as any).pureGoldInOz * GRAMS_PER_TROY_OZ)?.toFixed(2)} g)
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-gray-800">
                      <span className="text-sm text-slate-600 dark:text-gray-400">Raw Gold Needed:</span>
                      <span className="font-medium text-slate-900 dark:text-gray-100">
                        {result.value.toFixed(4)} Troy Oz ({(result as any).goldInGrams?.toFixed(2)} g)
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-gray-800">
                      <span className="text-sm text-slate-600 dark:text-gray-400">Pure Gold Content:</span>
                      <span className="font-medium text-green-700 dark:text-green-400">
                        {(result as any).pureGoldInOz?.toFixed(4)} Troy Oz ({(result as any).pureGoldInGrams?.toFixed(2)} g)
                      </span>
                    </div>
                  </>
                )}
                
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-gray-800">
                  <span className="text-sm text-slate-600 dark:text-gray-400">Price per Troy Oz (Pure):</span>
                  <span className="font-medium text-slate-900 dark:text-gray-100">{formatCurrency(goldPrice)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-gray-800">
                  <span className="text-sm text-slate-600 dark:text-gray-400">Exchange Rate:</span>
                  <span className="font-medium text-slate-900 dark:text-gray-100">
                    {isLoadingExchangeRates ? 'Loading...' : `1 USD = ${result.exchangeRate.toFixed(4)} ${selectedCurrency}`}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm font-medium text-slate-700">Total Value:</span>
                  <span className="font-bold text-lg text-green-600">
                    {conversionMode === 'goldToCurrency' 
                      ? formatCurrency(result.value, selectedCurrency)
                      : formatCurrency((result as any).usdValue || 0, 'USD')
                    }
                  </span>
                </div>
              </div>

              {/* Additional Info */}
              <Alert className="mt-4 bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800">
                <Info className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <AlertDescription className="text-amber-800 dark:text-amber-200">
                  <p className="font-medium">Market Information</p>
                  <p className="text-xs mt-1">
                    Prices are based on current market rates and may fluctuate. This calculator is for informational purposes only.
                  </p>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>

        {/* Historical Data */}
        {historicalData && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center">
                <History className="text-amber-600 dark:text-amber-400 mr-2" />
                Recent Price History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {Object.entries(historicalData).map(([period, price]) => {
                  const change = formatPercentage(goldPrice, price);
                  return (
                    <div key={period} className="text-center p-3 bg-slate-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-slate-600 dark:text-gray-400 mb-1">
                        {period === '24h' ? '24h ago' : period === '1w' ? '1 week ago' : period === '1m' ? '1 month ago' : period === '1y' ? '1 year ago' : period === '2y' ? '2 years ago' : period === '3y' ? '3 years ago' : '5 years ago'}
                      </p>
                      <p className="font-semibold text-slate-900 dark:text-gray-100">{formatCurrency(price)}</p>
                      <p className={`text-xs flex items-center justify-center ${change.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                        <ArrowUp className={`mr-1 h-3 w-3 ${change.isPositive ? '' : 'rotate-180'}`} />
                        {change.isPositive ? '+' : '-'}{change.value}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-slate-200 dark:border-gray-800 mt-12">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-sm text-slate-600 dark:text-gray-400 mb-4 md:mb-0">
              <p>Data provided by <span className="font-medium">Gold Price API</span> • Updated every 5 minutes</p>
            </div>
            <div className="flex items-center space-x-4 text-sm text-slate-500 dark:text-gray-500">
              <a href="#" className="hover:text-slate-700 dark:hover:text-gray-300 transition-colors">About</a>
              <a href="#" className="hover:text-slate-700 dark:hover:text-gray-300 transition-colors">API</a>
              <a href="#" className="hover:text-slate-700 dark:hover:text-gray-300 transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
