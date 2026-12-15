import { requireOptionalNativeModule } from 'expo-modules-core';

export type AppleRouteStop = { latitude: number; longitude: number; query?: string };
export type AppleRouteOptions = { departure: number; avoidTolls: boolean; avoidHighways: boolean };
export type AppleRoute = {
  distance: number;
  duration: number;
  steps: { points: [number, number][]; distance: number; duration: number }[];
};

type AppleRoutingModule = {
  route(stops: AppleRouteStop[], options: AppleRouteOptions): Promise<AppleRoute>;
};

/** Yalnizca iPhone derlemesinde vardir; Expo Go, Android ve web'de null olur. */
export const AppleRouting = requireOptionalNativeModule<AppleRoutingModule>('AppleRouting');
