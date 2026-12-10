"use client";

import { Camera, CameraOff, CircleAlert, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { FormAlert } from "@/components/form/form-alert";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { checkLivenessAction } from "@/features/kyc/actions";
import { captureSelfie } from "@/features/kyc/capture-selfie";
import { KYC_FAILURE_MESSAGES } from "@/features/kyc/messages";
import type { KycStatus } from "@/lib/api/kyc";

type CameraState = "idle" | "starting" | "live" | "captured" | "denied" | "unavailable";

type LivenessStepProps = {
  failed: boolean;
  onChecked: (kyc: KycStatus) => void;
};

export function LivenessStep({ failed, onChecked }: LivenessStepProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camera, setCamera] = useState<CameraState>("idle");
  const [selfie, setSelfie] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function startCamera() {
    setFormError(undefined);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera("unavailable");
      return;
    }
    setCamera("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      // The user may have left the step while the permission prompt was open.
      if (!mountedRef.current || !videoRef.current) {
        stopCamera();
        return;
      }
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCamera("live");
    } catch (error) {
      stopCamera();
      setCamera(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "unavailable");
    }
  }

  function takePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    try {
      setSelfie(captureSelfie(video));
    } catch {
      setFormError("We couldn't take the photo. Try again, or use another browser.");
      return;
    }
    stopCamera();
    setCamera("captured");
  }

  async function retake() {
    setSelfie(undefined);
    await startCamera();
  }

  async function submit() {
    if (!selfie) return;
    setFormError(undefined);
    setIsSubmitting(true);
    const result = await checkLivenessAction(selfie)
      .catch(() => ({ status: "error" as const, message: "We lost the connection. Check your internet and try again." }))
      .finally(() => setIsSubmitting(false));
    if (result.status === "success") {
      setSelfie(undefined);
      setCamera("idle");
      onChecked(result.kyc);
      return;
    }
    setFormError(result.message);
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h2 className="text-2xl font-medium">Biometric liveness check</h2>
        <p className="text-muted-foreground">
          Take a selfie so we can confirm a real person is completing this verification.
        </p>
      </div>
      {failed && !formError && camera !== "live" && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{KYC_FAILURE_MESSAGES.liveness_failed}</AlertDescription>
        </Alert>
      )}
      <FormAlert message={formError} />

      {camera === "idle" && <Instructions />}
      {camera === "denied" && (
        <Alert role="status">
          <CameraOff aria-hidden="true" />
          <AlertTitle>Camera access is blocked</AlertTitle>
          <AlertDescription>
            Allow camera access for this site in your browser settings (the camera icon in the address bar), then
            select Try again.
          </AlertDescription>
        </Alert>
      )}
      {camera === "unavailable" && (
        <Alert role="status">
          <CameraOff aria-hidden="true" />
          <AlertTitle>We couldn&apos;t start a camera</AlertTitle>
          <AlertDescription>
            Make sure a camera is connected and not used by another app, or continue on a phone with a front camera.
          </AlertDescription>
        </Alert>
      )}

      <div
        className={camera === "live" || camera === "starting" || camera === "captured" ? "grid justify-items-center gap-3" : "hidden"}
      >
        <div className="relative size-64 overflow-hidden rounded-full border-4 border-success bg-muted sm:size-72">
          <video
            ref={videoRef}
            playsInline
            muted
            aria-label="Camera preview"
            className={camera === "captured" ? "hidden" : "size-full -scale-x-100 object-cover"}
          />
          {selfie && (
            // eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing to optimise
            <img src={selfie} alt="Your selfie" className="size-full -scale-x-100 object-cover" />
          )}
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {camera === "starting" && "Starting the camera…"}
          {camera === "live" && "Position your face inside the circle, then take the photo."}
          {camera === "captured" && "Check that your whole face is clear and well lit."}
        </p>
      </div>

      {(camera === "idle" || camera === "denied" || camera === "unavailable") && (
        <Button type="button" size="xl" className="w-full" onClick={startCamera}>
          <Camera aria-hidden="true" />
          {camera === "idle" ? "Start camera" : "Try again"}
        </Button>
      )}
      {camera === "live" && (
        <Button type="button" size="xl" className="w-full" onClick={takePhoto}>
          Take photo
        </Button>
      )}
      {camera === "captured" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Button type="button" size="xl" variant="outline" onClick={retake} disabled={isSubmitting}>
            <RotateCcw aria-hidden="true" />
            Retake
          </Button>
          <Button type="button" size="xl" onClick={submit} disabled={isSubmitting}>
            {isSubmitting ? "Checking your selfie…" : "Use this photo"}
          </Button>
        </div>
      )}
    </div>
  );
}

function Instructions() {
  return (
    <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
      <li>Find good, even light and face the camera directly.</li>
      <li>Remove sunglasses, hats or anything covering your face.</li>
      <li>Your browser will ask to use the camera. The photo is sent for the check and not stored by PaySplit.</li>
    </ul>
  );
}
