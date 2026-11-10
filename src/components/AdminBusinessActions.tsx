import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { EyeOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

export function AdminBusinessActions({ business }: { business: { id: string; name: string; status: string } }) {
  const { t } = useT();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function act(remove: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const query = remove
        ? supabase.from("businesses").delete().eq("id", business.id)
        : supabase.from("businesses").update({ status: "em_analise", rejection_reason: null }).eq("id", business.id);
      const { data, error } = await query.select("id").single();
      if (error || !data) throw error ?? new Error("No business changed");
      setConfirming(false);
      toast.success(t(remove ? "deletedBusiness" : "unpublishedBusiness"));
      await qc.invalidateQueries();
    } catch {
      toast.error(t("businessActionFailed"));
    } finally {
      setBusy(false);
    }
  }

  return <>
    {business.status === "publicado" && <Button size="sm" variant="outline" disabled={busy} onClick={() => act(false)}><EyeOff />{t("unpublish")}</Button>}
    <Button size="sm" variant="destructive" disabled={busy} onClick={() => setConfirming(true)}><Trash2 />{t("deleteBusiness")}</Button>
    <AlertDialog open={confirming} onOpenChange={(open) => { if (!busy) setConfirming(open); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteBusinessTitle")}</AlertDialogTitle>
          <AlertDialogDescription className="break-words"><strong>{business.name}</strong><br />{t("deleteBusinessWarning")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t("cancel")}</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={() => act(true)}><Trash2 />{t("confirmDelete")}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}