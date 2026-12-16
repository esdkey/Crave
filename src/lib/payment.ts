import "server-only";
import { prisma } from "@/lib/prisma";

// SiteSetting keys for payment transfer numbers (editable from the dashboard).
export const PAYMENT_VODAFONE_KEY = "payment_vodafone_number";
export const PAYMENT_INSTAPAY_KEY = "payment_instapay_number";

// No built-in fallback numbers: showing a placeholder number would send
// real customers' money to a dummy account. An unset method is returned as
// null so the storefront hides that payment option entirely until the
// admin configures a real number (dashboard settings or env vars).
export async function getPaymentConfig() {
  const settings = await prisma.siteSetting.findMany({
    where: { key: { in: [PAYMENT_VODAFONE_KEY, PAYMENT_INSTAPAY_KEY] } },
  });
  const map = new Map(settings.map((s) => [s.key, s.value]));

  return {
    vodafoneNumber:
      map.get(PAYMENT_VODAFONE_KEY) ||
      process.env.PAYMENT_VODAFONE_NUMBER ||
      null,
    instapayNumber:
      map.get(PAYMENT_INSTAPAY_KEY) ||
      process.env.PAYMENT_INSTAPAY_NUMBER ||
      null,
  };
}

// Save a payment number setting (used by the dashboard settings action).
export async function setPaymentSetting(key: string, value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    await prisma.siteSetting.delete({ where: { key } }).catch(() => {});
    return;
  }
  await prisma.siteSetting.upsert({
    where: { key },
    update: { value: trimmed },
    create: { key, value: trimmed },
  });
}

// Return the raw stored values for editing in the dashboard.
// Falls back to env vars, then to an empty string so the admin can see
// (and fill in) a method that is not configured yet.
export async function getStoredPaymentSettings() {
  const settings = await prisma.siteSetting.findMany({
    where: { key: { in: [PAYMENT_VODAFONE_KEY, PAYMENT_INSTAPAY_KEY] } },
  });
  const map = new Map(settings.map((s) => [s.key, s.value]));

  const storedVodafone =
    map.get(PAYMENT_VODAFONE_KEY) ??
    process.env.PAYMENT_VODAFONE_NUMBER ??
    "";
  const storedInstapay =
    map.get(PAYMENT_INSTAPAY_KEY) ??
    process.env.PAYMENT_INSTAPAY_NUMBER ??
    "";

  return {
    vodafone: storedVodafone,
    instapay: storedInstapay,
  };
}
