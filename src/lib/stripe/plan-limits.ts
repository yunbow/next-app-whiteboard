import type { Plan } from "@prisma/client";

export type PlanLimits = {
  maxBoards: number;
  canCollaborate: boolean;
  canUseComments: boolean;
  canUseTemplates: boolean;
  canChat: boolean;
  canPoll: boolean;
  canExport: boolean;
  canUseDrive: boolean;
  canUseMinimap: boolean;
};

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  FREE: {
    maxBoards: 5,
    canCollaborate: false,
    canUseComments: false,
    canUseTemplates: false,
    canChat: false,
    canPoll: false,
    canExport: false,
    canUseDrive: false,
    canUseMinimap: false,
  },
  BASIC: {
    maxBoards: 20,
    canCollaborate: true,
    canUseComments: true,
    canUseTemplates: true,
    canChat: false,
    canPoll: false,
    canExport: false,
    canUseDrive: false,
    canUseMinimap: false,
  },
  PREMIUM: {
    maxBoards: Infinity,
    canCollaborate: true,
    canUseComments: true,
    canUseTemplates: true,
    canChat: true,
    canPoll: true,
    canExport: true,
    canUseDrive: true,
    canUseMinimap: true,
  },
};
