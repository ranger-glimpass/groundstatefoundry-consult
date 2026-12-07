import type { Metadata } from "next";
import Redirect from "@/components/Redirect";

/** The model API skill moved to /skills (which covers every product). Static-export redirect. */
export const metadata: Metadata = {
  title: "Skills",
  robots: { index: false, follow: true },
  alternates: { canonical: "/skills" },
};

export default function ModelSkillMoved() {
  return <Redirect to="/skills/" label="the skill page" />;
}
