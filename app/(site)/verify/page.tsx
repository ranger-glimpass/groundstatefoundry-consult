import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import VerifySignup from "@/components/VerifySignup";

export const metadata: Metadata = {
  title: "Confirm your email",
  description: "Confirm your email to get your Ground State Foundry API key.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** The sign-up email links here (?t=<token>). The page runs a short browser check, then creates the API key.
 *  Merely loading the link (mail scanners do) creates nothing: the check must be solved and posted. */
export default function VerifyPage() {
  return (
    <>
      <PageHeader eyebrow="api sign-up" title="Confirm your email" />
      <Container className="py-12">
        <VerifySignup />
      </Container>
    </>
  );
}
