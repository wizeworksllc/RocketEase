/*
 * The words of the monthly-cap refusal, shared by the server that says it and
 * the browser that recognises it (to offer "Raise the limit" instead of a dead end).
 */
export const AI_CAP_LEAD = "This workspace has used its AI credits for the month.";

export const aiCapText = (resetsOn: string) => `${AI_CAP_LEAD} Credits reset on ${resetsOn}.`;

export const isAiCapError = (message: string | null | undefined) => Boolean(message?.startsWith(AI_CAP_LEAD));
