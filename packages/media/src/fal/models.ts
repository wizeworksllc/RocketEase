/*
 * Every fal model, and how to build its request.
 *
 * One file per model family (kling.ts, images.ts, avatar.ts, voice.ts), each
 * holding its descriptors AND its request builders, so adding a model is one
 * family file plus one line in routes.ts. A descriptor without a builder fails
 * a test.
 */
import type { ModelDescriptor } from "../io";
import { AVATAR_MODELS, AVATAR_REQUESTS } from "./avatar";
import { IMAGE_MODELS, IMAGE_REQUESTS } from "./images";
import { KLING_MODELS, KLING_REQUESTS } from "./kling";
import { MINIMAX_MODELS, MINIMAX_REQUESTS } from "./minimax";
import type { FalRequest } from "./request";
import { VOICE_MODELS, VOICE_REQUESTS } from "./voice";

export const FAL_MODELS: ModelDescriptor[] = [...KLING_MODELS, ...IMAGE_MODELS, ...AVATAR_MODELS, ...VOICE_MODELS, ...MINIMAX_MODELS];

export const FAL_REQUESTS: Record<string, FalRequest> = { ...KLING_REQUESTS, ...IMAGE_REQUESTS, ...AVATAR_REQUESTS, ...VOICE_REQUESTS, ...MINIMAX_REQUESTS };
