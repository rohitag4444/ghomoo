import { DEMO_STORAGE_KEYS, readDemoStorage, writeDemoStorage } from "@/src/services/demoStorage.service";
import { getExperiencesForGuide } from "@/src/data/experiences";
import type { Experience } from "@/src/types/models";

interface GuideExperienceState { added: Experience[]; removedIds: string[]; overrides: Experience[]; unpublishedIds: string[] }
let cachedState: GuideExperienceState | null = null;

export const demoGuideDashboardService = {
  state(): GuideExperienceState {
    if (!cachedState) {
      const stored = readDemoStorage<Partial<GuideExperienceState>>(DEMO_STORAGE_KEYS.guideExperiences, {});
      cachedState = { added: stored.added ?? [], removedIds: stored.removedIds ?? [], overrides: stored.overrides ?? [], unpublishedIds: stored.unpublishedIds ?? [] };
    }
    return cachedState;
  },
  list(guideId: string) {
    const state = this.state();
    const base = [...getExperiencesForGuide(guideId), ...state.added.filter((item) => item.guideId === guideId)];
    return base.map((item) => state.overrides.find((override) => override.id === item.id) ?? item).filter((item) => !state.removedIds.includes(item.id));
  },
  add(experience: Experience) {
    const state = this.state();
    cachedState = { ...state, added: [experience, ...state.added] };
    writeDemoStorage(DEMO_STORAGE_KEYS.guideExperiences, cachedState);
    return experience;
  },
  remove(id: string) {
    const state = this.state();
    cachedState = { ...state, removedIds: [...state.removedIds, id] };
    writeDemoStorage(DEMO_STORAGE_KEYS.guideExperiences, cachedState);
  },
  update(id: string, changes: Partial<Experience>) {
    const state = this.state();
    const current = this.list("guide-aarav").find((item) => item.id === id);
    if (!current) return;
    const updated = { ...current, ...changes };
    cachedState = { ...state, overrides: [updated, ...state.overrides.filter((item) => item.id !== id)] };
    writeDemoStorage(DEMO_STORAGE_KEYS.guideExperiences, cachedState);
  },
  isPublished(id: string) {
    return !this.state().unpublishedIds.includes(id);
  },
  togglePublished(id: string) {
    const state = this.state();
    const unpublishedIds = state.unpublishedIds.includes(id) ? state.unpublishedIds.filter((item) => item !== id) : [...state.unpublishedIds, id];
    cachedState = { ...state, unpublishedIds };
    writeDemoStorage(DEMO_STORAGE_KEYS.guideExperiences, cachedState);
  },
};
