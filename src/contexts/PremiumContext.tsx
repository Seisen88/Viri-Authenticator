import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import Purchases, {
  CustomerInfo,
  PurchasesOfferings,
  PurchasesPackage,
  LOG_LEVEL,
} from 'react-native-purchases';

const API_KEY = 'test_VlsuTSvjjescpwyRFjeMRZFzmGK';
export const ENTITLEMENT_ID = 'Viri Pro';
export const FREE_ACCOUNT_LIMIT = 10;

// Set to true to test premium features in debug builds
const FORCE_PREMIUM_FOR_TESTING = __DEV__;

interface PremiumContextValue {
  isPremium: boolean;
  isLoading: boolean;
  offerings: PurchasesOfferings | null;
  purchase: (pkg: PurchasesPackage) => Promise<void>;
  restore: () => Promise<void>;
  refresh: () => Promise<void>;
}

const PremiumContext = createContext<PremiumContextValue>({
  isPremium: false,
  isLoading: true,
  offerings: null,
  purchase: async () => {},
  restore: async () => {},
  refresh: async () => {},
});

export const PremiumProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPremium, setIsPremium] = useState(FORCE_PREMIUM_FOR_TESTING);
  const [isLoading, setIsLoading] = useState(true);
  const [offerings, setOfferings] = useState<PurchasesOfferings | null>(null);

  useEffect(() => {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    if (Platform.OS === 'android') {
      Purchases.configure({ apiKey: API_KEY });
    }
    init();
  }, []);

  const init = async () => {
    try {
      const [info, off] = await Promise.all([
        Purchases.getCustomerInfo(),
        Purchases.getOfferings(),
      ]);
      if (!FORCE_PREMIUM_FOR_TESTING)
        setIsPremium(info.entitlements.active[ENTITLEMENT_ID] !== undefined);
      setOfferings(off);
    } catch {
      // RevenueCat not configured yet — treat as free
    } finally {
      setIsLoading(false);
    }
  };

  const refresh = useCallback(async () => {
    try {
      const info = await Purchases.getCustomerInfo();
      setIsPremium(info.entitlements.active[ENTITLEMENT_ID] !== undefined);
    } catch {}
  }, []);

  const purchase = useCallback(async (pkg: PurchasesPackage) => {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    setIsPremium(customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined);
  }, []);

  const restore = useCallback(async () => {
    const info = await Purchases.restorePurchases();
    setIsPremium(info.entitlements.active[ENTITLEMENT_ID] !== undefined);
  }, []);

  return (
    <PremiumContext.Provider value={{ isPremium, isLoading, offerings, purchase, restore, refresh }}>
      {children}
    </PremiumContext.Provider>
  );
};

export const usePremium = () => useContext(PremiumContext);
