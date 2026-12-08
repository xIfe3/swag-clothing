import { NextRequest, NextResponse } from "next/server";
import {
  getAdminEmailFromRequest,
  hasAdminBearerToken,
} from "@/server/admin-auth";
import { jsonError } from "@/server/http";
import {
  getR2StorageConfiguration,
  getStoredImageType,
  saveStoreImage,
} from "@/server/r2-storage";

const maximumImageBytes = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const isAuthorized =
    hasAdminBearerToken(request, "IMAGE_UPLOAD_SECRET") ||
    (await getAdminEmailFromRequest(request)) !== null;
  if (!isAuthorized) {
    return jsonError("Image upload is not authorized.", 401);
  }
  const config = getR2StorageConfiguration();
  if (!config) {
    return jsonError("Image uploads are not configured. Contact the site administrator.", 503);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Upload must use multipart form data.", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonError("Choose an image file to upload.", 400);
  }
  if (!["image/avif", "image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return jsonError("Use a JPEG, PNG, WebP, or AVIF image.", 415);
  }
  if (file.size < 1 || file.size > maximumImageBytes) {
    return jsonError("Images must be smaller than 10 MB.", 413);
  }

  let data: Uint8Array;
  try {
    data = new Uint8Array(await file.arrayBuffer());
  } catch (issue) {
    console.error("Uploaded image could not be read", issue);
    return jsonError("Image could not be read. Please retry.", 400);
  }

  const imageType = getStoredImageType(data, file.type);
  if (!imageType) {
    return jsonError("The uploaded file is not a valid supported image.", 415);
  }

  try {
    const image = await saveStoreImage(data, imageType, config);
    return NextResponse.json(image);
  } catch (issue) {
    console.error("Store image upload failed", issue);
    return jsonError("Image could not be saved. Please try again.", 502);
  }
}
