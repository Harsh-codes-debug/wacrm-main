/**
 * Multi-tenant configuration contract so the visual automation engine,
 * BullMQ + Valkey worker, and webhook layer can be reused unchanged for
 * future commercial CRM clients without hardcoded brand assumptions.
 */

export interface AutomationTenantConfig {
  tenantId: string;
  brandName: string;
  queuePrefix: string;
  webhookBaseUrl: string | null;
  defaultTimezone: string;
  maxRetriesCap: number;
  enforceOptInByDefault: boolean;
}

export function resolveAutomationTenantConfig(
  overrides: Partial<AutomationTenantConfig> = {},
): AutomationTenantConfig {
  return {
    tenantId:
      overrides.tenantId ??
      (process.env.AUTOMATION_TENANT_ID || "elcolonia"),
    brandName:
      overrides.brandName ??
      (process.env.NEXT_PUBLIC_BRAND_NAME || "El Colonia CRM"),
    queuePrefix:
      overrides.queuePrefix ??
      (process.env.AUTOMATION_QUEUE_PREFIX || "crm-automation"),
    webhookBaseUrl:
      overrides.webhookBaseUrl ??
      (process.env.NEXT_PUBLIC_APP_URL || null),
    defaultTimezone:
      overrides.defaultTimezone ??
      (process.env.AUTOMATION_DEFAULT_TIMEZONE || "Asia/Kolkata"),
    maxRetriesCap: overrides.maxRetriesCap ?? 5,
    enforceOptInByDefault: overrides.enforceOptInByDefault ?? true,
  };
}
