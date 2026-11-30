import { PageIntro } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import { Card } from "@/components/ui/card";
import { ProfileForm } from "@/components/profile-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  const supabase = await createClient();
  const [{ data: profile }, { data: accounts }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("external_accounts").select("provider,external_username").eq("user_id", user.id),
  ]);
  if (profile?.username) redirect(`/u/${profile.username}`);
  const accountMap = Object.fromEntries((accounts ?? []).map((account) => [account.provider, account.external_username]));
  const formProfile = { ...profile, kaggle_username: accountMap.kaggle, github_username: accountMap.github };

  return <div className={`${product.page} max-w-3xl`}><PageIntro title="Set up your profile" description="Choose the name and details to show on your public profile."/><Card className="mt-8 p-6"><ProfileForm profile={formProfile}/></Card></div>;
}
