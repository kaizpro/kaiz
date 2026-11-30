import { PageIntro } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { ProfileForm } from "@/components/profile-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function EditProfilePage() {
  const user = await requireUser("/settings/profile");
  const supabase = await createClient();
  const [{ data: profile }, { data: accounts }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("external_accounts").select("provider,external_username").eq("user_id", user.id),
  ]);

  if (!profile?.username) redirect("/onboarding");

  const accountMap = Object.fromEntries((accounts ?? []).map((account) => [account.provider, account.external_username]));
  const formProfile = { ...profile, kaggle_username: accountMap.kaggle, github_username: accountMap.github };

  return <div className={`${product.page} max-w-3xl`}><PageIntro title="Edit profile" description="Update the public information shown on your profile."/><Card className="mt-8 p-6"><ProfileForm profile={formProfile}/></Card></div>;
}
