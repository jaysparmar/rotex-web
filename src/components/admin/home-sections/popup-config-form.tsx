"use client";

import { useForm, useFieldArray, useWatch, FormProvider } from "react-hook-form";
import { toast } from "sonner";
import {
  AddButton,
  Field,
  RepeaterItem,
  SelectField,
  SwitchField,
  TextAreaField,
  TextField,
} from "@/components/admin/form-fields";
import { MediaField } from "@/components/admin/media-field";
import { SaveBar } from "@/components/admin/section-form-shell";
import { useSaveAction } from "@/hooks/use-save-action";
import { savePopups } from "@/app/admin/(dashboard)/global/popup/actions";
import { ALL_PAGES, POPUP_PAGES } from "@/lib/popup";

type FormValues = { popups: PrismaJson.SitePopupData[] };
type PageOption = { value: string; label: string };

export function PopupConfigForm({
  popups,
  industryPages,
}: {
  popups: PrismaJson.SitePopupData[];
  industryPages: PageOption[];
}) {
  const form = useForm<FormValues>({ defaultValues: { popups } });
  // keyName: the popup's own `id` must not be overwritten by react-hook-form's key.
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "popups", keyName: "key" });
  const watched = useWatch({ control: form.control, name: "popups" });
  const { pending, error, success, run } = useSaveAction();
  const options = [...POPUP_PAGES, ...industryPages];

  function onSubmit(values: FormValues) {
    run(async () => {
      const result = await savePopups(values.popups);
      if (result.error) {
        toast.error(result.error);
        throw new Error(result.error);
      }
      toast.success("Popups saved");
    });
  }

  function togglePage(index: number, page: string) {
    const pages = form.getValues(`popups.${index}.pages`);
    form.setValue(
      `popups.${index}.pages`,
      pages.includes(page) ? pages.filter((p) => p !== page) : [...pages, page],
      { shouldDirty: true }
    );
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-2xl space-y-6">
        {fields.map((field, i) => {
          const popup = watched?.[i] ?? field;
          const allPages = popup.pages.includes(ALL_PAGES);
          return (
            <RepeaterItem key={field.key} title={popup.name || `Popup ${i + 1}`} onRemove={() => remove(i)}>
              <SwitchField
                label="Show this popup"
                checked={popup.enabled}
                onCheckedChange={(v) => form.setValue(`popups.${i}.enabled`, v, { shouldDirty: true })}
              />
              <TextField label="Name (for your reference)" {...form.register(`popups.${i}.name`)} />
              <MediaField name={`popups.${i}.image`} mediaType="image" defaultMode="upload" previewFit="contain" />
              <TextField
                label="Link opened on click (optional)"
                placeholder="/contact or https://example.com"
                {...form.register(`popups.${i}.link`)}
              />
              <SwitchField
                label="Open link in a new tab"
                checked={popup.newTab}
                onCheckedChange={(v) => form.setValue(`popups.${i}.newTab`, v, { shouldDirty: true })}
              />

              <Field label="Show on pages">
                <div className="grid gap-2 sm:grid-cols-2">
                  {options.map((opt) => (
                    <label key={opt.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={popup.pages.includes(opt.value)}
                        disabled={allPages && opt.value !== ALL_PAGES}
                        onChange={() => togglePage(i, opt.value)}
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </Field>
              <TextAreaField
                label="Other page paths (one per line, end with /* to include sub-pages)"
                placeholder="/industries/process/cement"
                {...form.register(`popups.${i}.customPaths`)}
              />

              <SelectField
                label="How often"
                options={[
                  { value: "session", label: "Once per visit (browser session)" },
                  { value: "always", label: "Every time the page opens" },
                ]}
                value={popup.frequency}
                onChange={(e) =>
                  form.setValue(`popups.${i}.frequency`, e.target.value as "session" | "always", { shouldDirty: true })
                }
              />
            </RepeaterItem>
          );
        })}

        <AddButton
          label="Add popup"
          onClick={() =>
            append({
              id: crypto.randomUUID(),
              enabled: true,
              name: "",
              image: { src: "", alt: "" },
              link: "",
              newTab: false,
              pages: [],
              customPaths: "",
              frequency: "session",
            })
          }
        />

        <SaveBar pending={pending} error={error} success={success} />
      </form>
    </FormProvider>
  );
}
