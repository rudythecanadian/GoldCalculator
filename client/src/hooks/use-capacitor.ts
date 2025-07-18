import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Device } from '@capacitor/device';

export function useCapacitor() {
  const [isNative, setIsNative] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<any>(null);

  useEffect(() => {
    const initializeCapacitor = async () => {
      setIsNative(Capacitor.isNativePlatform());
      
      if (Capacitor.isNativePlatform()) {
        // Get device information
        const info = await Device.getInfo();
        setDeviceInfo(info);
        
        // Configure status bar
        await StatusBar.setStyle({ style: Style.Default });
        await StatusBar.setBackgroundColor({ color: '#ffffff' });
        
        // Hide splash screen
        await SplashScreen.hide();
      }
    };

    initializeCapacitor();
  }, []);

  const triggerHaptic = async (style: ImpactStyle = ImpactStyle.Light) => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style });
    }
  };

  const triggerSuccessHaptic = () => triggerHaptic(ImpactStyle.Light);
  const triggerErrorHaptic = () => triggerHaptic(ImpactStyle.Heavy);

  return {
    isNative,
    deviceInfo,
    triggerHaptic,
    triggerSuccessHaptic,
    triggerErrorHaptic,
  };
}