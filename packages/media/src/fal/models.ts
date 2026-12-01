/*
 * Every fal model, and how to build its request.
 *
 * One file per model family (kling.ts, images.ts), each holding its
 * descriptors AND its request builders, so adding a model is one family file
 * plus one line in routes.ts. A descriptor without a builder fails a test.
 */
import type { ModelDescriptor } from "../io";
import { IMAGE_MODELS, IMAGE_REQUESTS } from "./images";
import { KLING_MODELS, KLING_REQUESTS } from "./kling";
import type { FalRequest } from "./request";

export const FAL_MODELS: ModelDescriptor[] = [...KLING_MODELS, ...IMAGE_MODELS];

export const FAL_REQUESTS: Record<string, FalRequest> = { ...KLING_REQUESTS, ...IMAGE_REQUESTS };
