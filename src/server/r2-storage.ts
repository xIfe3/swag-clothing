import "server-only";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const imageTypes = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type StoredImageType = keyof typeof imageTypes;

export interface R2StorageConfiguration {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
}

export function getR2PublicBaseUrl() {
  const configuredUrl = process.env.R2_PUBLIC_BASE_URL;
  if (!configuredUrl) return null;
  try {
    const url = new URL(configuredUrl);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function getR2StorageConfiguration(): R2StorageConfiguration | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  const publicBaseUrl = getR2PublicBaseUrl();
  if (
    !accountId ||
    !/^[a-f0-9]{32}$/i.test(accountId) ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucketName ||
    !publicBaseUrl
  ) {
    return null;
  }
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicBaseUrl,
  };
}

export function isStoreImageUrl(value: string) {
  const publicBaseUrl = getR2PublicBaseUrl();
  if (!publicBaseUrl) return false;
  try {
    const url = new URL(value);
    return (
      url.origin === publicBaseUrl &&
      !url.username &&
      !url.password &&
      url.search === "" &&
      url.hash === "" &&
      /^\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:avif|jpg|png|webp)$/i.test(
        url.pathname,
      )
    );
  } catch {
    return false;
  }
}

function isAvif(data: Uint8Array) {
  if (data.length < 16 || Buffer.from(data.subarray(4, 8)).toString() !== "ftyp") {
    return false;
  }
  const brands = Buffer.from(data.subarray(8, Math.min(data.length, 32))).toString();
  return brands.includes("avif") || brands.includes("avis");
}

export function getStoredImageType(
  data: Uint8Array,
  declaredType: string,
): StoredImageType | null {
  let detectedType: StoredImageType | null = null;
  if (
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  ) {
    detectedType = "image/jpeg";
  } else if (
    data.length >= 8 &&
    Buffer.from(data.subarray(0, 8)).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  ) {
    detectedType = "image/png";
  } else if (
    data.length >= 12 &&
    Buffer.from(data.subarray(0, 4)).toString() === "RIFF" &&
    Buffer.from(data.subarray(8, 12)).toString() === "WEBP"
  ) {
    detectedType = "image/webp";
  } else if (isAvif(data)) {
    detectedType = "image/avif";
  }

  return detectedType === declaredType && detectedType in imageTypes
    ? detectedType
    : null;
}

export async function saveStoreImage(
  data: Uint8Array,
  type: StoredImageType,
  config: R2StorageConfiguration,
) {
  const key = `${randomUUID()}.${imageTypes[type]}`;
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: config.bucketName,
        Key: key,
        Body: Buffer.from(data),
        ContentType: type,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
  } finally {
    client.destroy();
  }

  return { id: key, url: `${config.publicBaseUrl}/${key}` };
}
