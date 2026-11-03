import { DEMO_STORAGE_KEYS, readDemoStorage, writeDemoStorage } from "@/src/services/demoStorage.service";

export interface DemoProfile {
  phone: string;
  homeCity: string;
  preferences: string[];
  profilePhotoName?: string;
}

const defaultProfile: DemoProfile = { phone: "+91 98765 43210", homeCity: "Mumbai", preferences: ["Culture", "Food", "Slow travel"] };
let cachedProfile: DemoProfile | null = null;

export const demoProfileService = {
  get() { if (!cachedProfile) cachedProfile = readDemoStorage<DemoProfile>(DEMO_STORAGE_KEYS.profile, defaultProfile); return cachedProfile; },
  save(profile: DemoProfile) { cachedProfile = profile; writeDemoStorage(DEMO_STORAGE_KEYS.profile, profile); return profile; },
};
