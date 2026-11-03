import { readDemoStorage, writeDemoStorage } from "@/src/services/demoStorage.service";
import type { Review } from "@/src/types/models";

let cachedReviews: Review[] | null = null;

export const demoReviewService = {
  list() { if (!cachedReviews) cachedReviews = readDemoStorage<Review[]>("ghoomo-demo-reviews", []); return cachedReviews; },
  submit(review: Omit<Review, "id" | "createdAt">) { const created = { ...review, id: `demo-review-${Date.now()}`, createdAt: new Date().toISOString() }; cachedReviews = [created, ...this.list()]; writeDemoStorage("ghoomo-demo-reviews", cachedReviews); return created; },
};
