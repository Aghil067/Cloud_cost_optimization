import { createContext, useContext, useMemo, useState } from 'react';

const CURRENCIES = {
  USD: { code: 'USD', label: 'US Dollar', symbol: '$', locale: 'en-US', rate: 1 },
  INR: { code: 'INR', label: 'Indian Rupee', symbol: '₹', locale: 'en-IN', rate: 83.3 },
  EUR: { code: 'EUR', label: 'Euro', symbol: '€', locale: 'de-DE', rate: 0.92 },
  GBP: { code: 'GBP', label: 'British Pound', symbol: '£', locale: 'en-GB', rate: 0.79 },
};

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const [currencyCode, setCurrencyCode] = useState(() => localStorage.getItem('cloudoptima_currency') || 'USD');

  const currency = CURRENCIES[currencyCode] || CURRENCIES.USD;

  const setCurrency = (nextCode) => {
    const validCode = CURRENCIES[nextCode] ? nextCode : 'USD';
    setCurrencyCode(validCode);
    localStorage.setItem('cloudoptima_currency', validCode);
  };

  const convertAmount = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 0;
    return numeric * currency.rate;
  };

  const formatCurrency = (value, options = {}) => {
    const converted = convertAmount(value);
    const rawMin = Number.isInteger(options.minimumFractionDigits) ? options.minimumFractionDigits : null;
    const rawMax = Number.isInteger(options.maximumFractionDigits) ? options.maximumFractionDigits : null;
    const normalizedMin = Math.min(Math.max(rawMin ?? Math.min(rawMax ?? 2, 2), 0), 20);
    const normalizedMax = Math.min(Math.max(rawMax ?? Math.max(normalizedMin, 2), normalizedMin), 20);

    return new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: normalizedMin,
      maximumFractionDigits: normalizedMax,
    }).format(converted);
  };

  const value = useMemo(() => ({
    currencies: Object.values(CURRENCIES),
    currency,
    setCurrency,
    convertAmount,
    formatCurrency,
  }), [currency]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return context;
}
