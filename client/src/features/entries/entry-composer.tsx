import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldLabel } from "@/components/ui/field";
import { InlineError } from "@/components/feedback/inline-error";

interface EntryDraft {
  title: string;
  body: string;
}

export function EntryComposer() {
  const [preview, setPreview] = useState<EntryDraft | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EntryDraft>({
    defaultValues: { title: "", body: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });

  return (
    <section
      id="composer"
      tabIndex={-1}
      className="mb-5 border-y bg-paper-inset/50 px-4 py-6 md:px-6"
      aria-labelledby="composer-title"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="composer-title" className="text-xl font-medium tracking-tight">
          A note for the day.
        </h2>
        <span className="eyebrow text-ink-soft">Sample notebook</span>
      </div>
      <form noValidate onSubmit={handleSubmit((draft) => setPreview(draft))} className="space-y-4">
        <Field data-invalid={Boolean(errors.title)}>
          <FieldLabel htmlFor="entry-title">Title</FieldLabel>
          <Input
            id="entry-title"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "entry-title-error" : undefined}
            {...register("title", {
              validate: (value) => value.trim().length > 0 || "Give your entry a title.",
              maxLength: { value: 80, message: "Keep the title to 80 characters." },
            })}
          />
          {errors.title && <InlineError id="entry-title-error">{errors.title.message}</InlineError>}
        </Field>
        <Field data-invalid={Boolean(errors.body)}>
          <FieldLabel htmlFor="entry-body">Your entry</FieldLabel>
          <Textarea
            id="entry-body"
            rows={3}
            className="resize-y"
            aria-invalid={Boolean(errors.body)}
            aria-describedby={`entry-help${errors.body ? " entry-body-error" : ""}`}
            {...register("body", {
              validate: (value) => value.trim().length > 0 || "Write a few words for the page.",
              maxLength: { value: 1200, message: "Keep this note to 1,200 characters." },
            })}
          />
          {errors.body && <InlineError id="entry-body-error">{errors.body.message}</InlineError>}
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p id="entry-help" className="max-w-64 text-xs leading-relaxed text-ink-soft">
            Preview only. Nothing is saved or published. Posting arrives with the entries API.
          </p>
          <Button type="submit" className="max-w-full whitespace-normal" disabled={isSubmitting}>
            {isSubmitting ? "Preparing…" : "Preview note"} <span aria-hidden="true">↗</span>
          </Button>
        </div>
        <div aria-live="polite" aria-atomic="true">
          {preview && (
            <div className="border-t pt-5">
              <p className="eyebrow mb-3 text-olive">Preview — not published</p>
              <h3 className="text-xl font-medium tracking-tight">{preview.title}</h3>
              <p className="reading-copy mt-3 whitespace-pre-wrap">{preview.body}</p>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
