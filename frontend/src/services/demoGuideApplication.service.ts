import { DEMO_STORAGE_KEYS, readDemoStorage, writeDemoStorage } from "@/src/services/demoStorage.service";
import type { GuideApplication } from "@/src/types/models";

let cachedApplication: GuideApplication | null = null;
let initialized = false;

export const demoGuideApplicationService = {
  get() {
    if (!initialized) {
      cachedApplication = readDemoStorage<GuideApplication | null>(DEMO_STORAGE_KEYS.guideApplication, null);
      initialized = true;
    }
    return cachedApplication;
  },

  submit(application: Omit<GuideApplication, "id" | "status" | "submittedAt">) {
    const created: GuideApplication = {
      ...application,
      id: `demo-application-${Date.now()}`,
      status: "under-review",
      submittedAt: new Date().toISOString(),
    };
    cachedApplication = created;
    initialized = true;
    writeDemoStorage(DEMO_STORAGE_KEYS.guideApplication, created);
    return created;
  },
};
