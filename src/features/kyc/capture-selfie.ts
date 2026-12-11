/** Longest edge of the selfie sent for the liveness check: enough for the provider, small enough to upload fast. */
const SELFIE_MAX_EDGE = 640;
const SELFIE_JPEG_QUALITY = 0.85;

/** Grabs the current video frame as a JPEG data URL, scaled down to SELFIE_MAX_EDGE. */
export function captureSelfie(video: HTMLVideoElement): string {
  const scale = Math.min(1, SELFIE_MAX_EDGE / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", SELFIE_JPEG_QUALITY);
}
