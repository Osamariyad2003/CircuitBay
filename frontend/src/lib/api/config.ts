export const apiConfig = {
  baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  wsUrl: process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:5000/hubs/store",
  timeout: 15000,
};

export const paymentConfig = {
  provider: (process.env.NEXT_PUBLIC_PAYMENT_PROVIDER || "stripe") as "stripe" | "cliq" | "manual",
  stripePublicKey: process.env.NEXT_PUBLIC_STRIPE_PK || "",
  cliqMerchantId: process.env.NEXT_PUBLIC_CLIQ_MERCHANT_ID || "",
  currency: "JOD",
  locale: "en-JO",
};

export const storageConfig = {
  cdnUrl: process.env.NEXT_PUBLIC_CDN_URL || "http://localhost:9000/circuitbay",
  maxUploadSizeMb: 10,
  allowedImageTypes: ["image/jpeg", "image/png", "image/webp"],
};

export const unsplashConfig = {
  accessKey: process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY || "",
  baseUrl: "https://api.unsplash.com",
};
