import { adminHandlers } from './admin';
import { authHandlers } from './auth';
import { profileTemplateHandlers } from './profileTemplates';
import { studentHandlers } from './students';

/** Every mock handler, one file per contract area (DHE_CONSOLE_PLAN.md section 9). Each milestone adds its file here. */
export const handlers = [...authHandlers, ...adminHandlers, ...profileTemplateHandlers, ...studentHandlers];
