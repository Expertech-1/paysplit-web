import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { checkLivenessAction } from "@/features/kyc/actions";
import type { KycStatus } from "@/lib/api/kyc";

import { LivenessStep } from "./liveness-step";

vi.mock("@/features/kyc/actions", () => ({ checkLivenessAction: vi.fn() }));
vi.mock("@/features/kyc/capture-selfie", () => ({ captureSelfie: () => "data:image/jpeg;base64,/9j/selfie" }));

const stopTrack = vi.fn();

function mockCamera(getUserMedia: () => Promise<MediaStream>) {
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockReturnValue(1280);
}

const liveStream = () => Promise.resolve({ getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream);

afterEach(() => {
  Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true });
});

describe("LivenessStep", () => {
  it("asks for the camera only when the user starts it", async () => {
    const getUserMedia = vi.fn(liveStream);
    mockCamera(getUserMedia);
    render(<LivenessStep failed={false} onChecked={vi.fn()} />);

    expect(getUserMedia).not.toHaveBeenCalled();
    await userEvent.setup().click(screen.getByRole("button", { name: "Start camera" }));

    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(await screen.findByRole("button", { name: "Take photo" })).toBeInTheDocument();
  });

  it("explains how to unblock a denied camera", async () => {
    mockCamera(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    render(<LivenessStep failed={false} onChecked={vi.fn()} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Start camera" }));

    expect(await screen.findByText("Camera access is blocked")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("says when the browser has no camera", async () => {
    render(<LivenessStep failed={false} onChecked={vi.fn()} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Start camera" }));

    expect(await screen.findByText("We couldn't start a camera")).toBeInTheDocument();
  });

  it("sends the selfie, stops the camera and reports the new status", async () => {
    const approved = { status: "approved" } as KycStatus;
    vi.mocked(checkLivenessAction).mockResolvedValue({ status: "success", kyc: approved });
    const onChecked = vi.fn();
    mockCamera(liveStream);
    const user = userEvent.setup();
    render(<LivenessStep failed={false} onChecked={onChecked} />);

    await user.click(screen.getByRole("button", { name: "Start camera" }));
    await user.click(await screen.findByRole("button", { name: "Take photo" }));
    expect(stopTrack).toHaveBeenCalled();
    expect(screen.getByRole("img", { name: "Your selfie" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Use this photo" }));

    expect(checkLivenessAction).toHaveBeenCalledWith("data:image/jpeg;base64,/9j/selfie");
    expect(onChecked).toHaveBeenCalledWith(approved);
  });

  it("stops the camera if it fails to play", async () => {
    mockCamera(liveStream);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new DOMException("aborted", "AbortError"));
    render(<LivenessStep failed={false} onChecked={vi.fn()} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Start camera" }));

    expect(await screen.findByText("We couldn't start a camera")).toBeInTheDocument();
    expect(stopTrack).toHaveBeenCalled();
  });

  it("lets the user retry when the check request fails", async () => {
    vi.mocked(checkLivenessAction).mockRejectedValue(new Error("network"));
    mockCamera(liveStream);
    const user = userEvent.setup();
    render(<LivenessStep failed={false} onChecked={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Start camera" }));
    await user.click(await screen.findByRole("button", { name: "Take photo" }));
    await user.click(screen.getByRole("button", { name: "Use this photo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("lost the connection");
    expect(screen.getByRole("button", { name: "Use this photo" })).toBeEnabled();
  });

  it("explains a failed liveness check", () => {
    render(<LivenessStep failed onChecked={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't confirm a live selfie");
  });
});
