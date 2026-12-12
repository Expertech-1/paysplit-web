import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { PageHeader } from "@/components/layout/page-header";
import { Section } from "@/components/lists/section";
import { NotificationsForm } from "@/components/settings/notifications-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { SignOutEverywhere } from "@/components/settings/sign-out-everywhere";
import { StatusBadge, type StatusTone } from "@/components/states/status-badge";
import { HOME_PATH } from "@/lib/auth/route-access";
import { ApiError } from "@/lib/api/http";
import { getKycStatus, type KycStatus } from "@/lib/api/kyc";
import {
  requireAccessToken,
  requireUser,
  SESSION_EXPIRED_PATH,
} from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

const KYC_STATUS: Record<
  KycStatus["status"],
  { label: string; tone: StatusTone }
> = {
  not_started: { label: "Not started", tone: "neutral" },
  in_progress: { label: "In progress", tone: "info" },
  action_required: { label: "Action required", tone: "danger" },
  approved: { label: "Verified", tone: "success" },
};

/** The customer's account, profile, email preferences, password and sessions. */
export default async function SettingsPage() {
  const user = await requireUser();
  const kyc = user.emailVerified ? await loadKycStatus() : null;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Settings"
        crumbs={[
          { label: "Dashboard", href: HOME_PATH },
          { label: "Settings" },
        ]}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,--spacing(88))_minmax(0,1fr)]">
        <div className="grid gap-6">
          <Section title="Account">
            <dl className="grid gap-4">
              <AccountDetail term="Name">{`${user.firstName} ${user.lastName}`}</AccountDetail>
              <AccountDetail term="Email">{user.email}</AccountDetail>
              <AccountDetail term="Email status">
                <StatusBadge tone={user.emailVerified ? "success" : "danger"}>
                  {user.emailVerified ? "Verified" : "Not verified"}
                </StatusBadge>
              </AccountDetail>
              <AccountDetail term="Identity verification">
                <KycSummary kyc={kyc} emailVerified={user.emailVerified} />
              </AccountDetail>
            </dl>
            <p className="text-sm text-muted-foreground">
              Your name and email can&apos;t be changed here because they are on
              your identity checks and salary account. Contact support if either
              is wrong.
            </p>
          </Section>
          <Section title="Sessions">
            <SignOutEverywhere />
          </Section>
        </div>
        <div className="grid gap-6">
          <Section title="Profile">
            {user.emailVerified ? (
              <ProfileForm
                defaults={{
                  country: user.country,
                  phoneNumber: user.phoneNumber,
                }}
                countryLocked={
                  kyc === undefined ||
                  (kyc !== null && kyc.status !== "not_started")
                }
              />
            ) : (
              <VerifyEmailFirst email={user.email} />
            )}
          </Section>
          <Section title="Email notifications">
            {user.emailVerified ? (
              <NotificationsForm
                defaults={{ activityEmails: user.activityEmails }}
              />
            ) : (
              <VerifyEmailFirst email={user.email} />
            )}
          </Section>
          <Section title="Password">
            <ChangePasswordForm />
          </Section>
        </div>
      </div>
    </div>
  );
}

/** The KYC status, or undefined when it could not be loaded (the page still renders). */
async function loadKycStatus(): Promise<KycStatus | undefined> {
  const accessToken = await requireAccessToken();
  try {
    return await getKycStatus({ accessToken });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401)
      redirect(SESSION_EXPIRED_PATH);
    console.error("KYC status could not be loaded", {
      error: error instanceof Error ? error.name : "unknown",
    });
    return undefined;
  }
}

function AccountDetail({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

function KycSummary({
  kyc,
  emailVerified,
}: {
  kyc: KycStatus | null | undefined;
  emailVerified: boolean;
}) {
  if (!emailVerified)
    return (
      <span className="text-muted-foreground">Verify your email first</span>
    );
  if (!kyc)
    return (
      <span className="text-muted-foreground">
        Couldn&apos;t load just now. Refresh to try again.
      </span>
    );
  const status = KYC_STATUS[kyc.status];
  return (
    <span className="flex flex-wrap items-center gap-2">
      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      {kyc.status !== "approved" && (
        <Link
          href="/verify"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          {kyc.status === "not_started" ? "Start verification" : "Continue verification"}
        </Link>
      )}
    </span>
  );
}

function VerifyEmailFirst({ email }: { email: string }) {
  return (
    <p role="status" className="text-muted-foreground">
      Verify your email first. Open the link we sent to {email}, then come back.
    </p>
  );
}
