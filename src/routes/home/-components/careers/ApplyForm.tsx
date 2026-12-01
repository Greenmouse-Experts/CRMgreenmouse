import { useState } from "react";
import axios from "axios";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import type { PublicVacancy } from "@/api/publicCareersApi";
import { useSubmitPublicApplication } from "@/api/publicCareersApi";
import { uploadFile } from "@/api/fileApi";
import { extract_message } from "@/helpers/errors";
import { get_user_value } from "@/store/authStore";
import { vacancyTitle } from "./careersUtils";
import ResumeUpload, {
  RESUME_MAX_BYTES,
  isResumeFile,
} from "./ResumeUpload";

interface ApplyFormProps {
  companySlug: string;
  vacancy: PublicVacancy;
  onDone: () => void;
}

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  resumeUrl: string;
}

const initialForm: FormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  resumeUrl: "",
};

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isHttpUrl = (value: string) => /^https?:\/\/\S+$/i.test(value);

export default function ApplyForm({
  companySlug,
  vacancy,
  onDone,
}: ApplyFormProps) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>(
    {},
  );
  const [submitted, setSubmitted] = useState(false);
  const [resumeMode, setResumeMode] = useState<"upload" | "link">("upload");
  const [resumeFileName, setResumeFileName] = useState<string>();
  const mutation = useSubmitPublicApplication(companySlug);
  const upload = useMutation({ mutationFn: uploadFile });
  const canUpload = Boolean(get_user_value()?.accessToken);

  const update =
    (field: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };

  const switchToLink = () => {
    setResumeMode("link");
    setForm((current) => ({ ...current, resumeUrl: "" }));
    setResumeFileName(undefined);
    setErrors((current) => ({ ...current, resumeUrl: undefined }));
  };

  const switchToUpload = () => {
    setResumeMode("upload");
    setForm((current) => ({ ...current, resumeUrl: "" }));
    setResumeFileName(undefined);
    setErrors((current) => ({ ...current, resumeUrl: undefined }));
  };

  const handleResumeFile = async (file: File) => {
    if (!isResumeFile(file)) {
      toast.error("Choose a PDF, DOC, or DOCX file.");
      return;
    }
    if (file.size > RESUME_MAX_BYTES) {
      toast.error("Choose a file smaller than 5 MB.");
      return;
    }

    if (!canUpload) {
      switchToLink();
      toast.error(
        "Resume upload needs a signed-in session. Paste a link to your resume instead.",
      );
      return;
    }

    try {
      const url = await upload.mutateAsync(file);
      if (!url) throw new Error("The upload did not return a file URL.");

      setForm((current) => ({ ...current, resumeUrl: url }));
      setResumeFileName(file.name);
      setErrors((current) => ({ ...current, resumeUrl: undefined }));
      toast.success("Resume uploaded.");
    } catch (error) {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;
      if (status === 401 || status === 403) {
        switchToLink();
        toast.error(
          "Resume upload needs a signed-in session. Paste a link to your resume instead.",
        );
        return;
      }
      toast.error(extract_message(error));
    }
  };

  const removeResume = () => {
    setForm((current) => ({ ...current, resumeUrl: "" }));
    setResumeFileName(undefined);
  };

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.firstName.trim()) next.firstName = "First name is required.";
    if (!form.lastName.trim()) next.lastName = "Last name is required.";
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!isEmail(form.email.trim()))
      next.email = "Enter a valid email address.";
    if (
      resumeMode === "link" &&
      form.resumeUrl.trim() &&
      !isHttpUrl(form.resumeUrl.trim())
    ) {
      next.resumeUrl = "Resume link must start with http:// or https://.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    if (!vacancy.id) {
      toast.error("This role is no longer accepting applications.");
      return;
    }

    try {
      await mutation.mutateAsync({
        vacancyId: vacancy.id,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        ...(form.resumeUrl.trim() ? { resumeUrl: form.resumeUrl.trim() } : {}),
      });
      setSubmitted(true);
      toast.success("Application submitted.");
    } catch (error) {
      toast.error(extract_message(error));
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="size-7" />
        </span>
        <h4 className="mt-4 text-xl font-bold">Application received</h4>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-base-content/60">
          Thanks for applying for <strong>{vacancyTitle(vacancy)}</strong>. The
          hiring team will review your details and reach out if there is a fit.
        </p>
        <button type="button" onClick={onDone} className="btn btn-primary mt-6">
          Done
          <ArrowRight className="size-4" />
        </button>
      </div>
    );
  }

  const busy = mutation.isPending || upload.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-base-content/60">
        Applying for{" "}
        <span className="font-semibold text-base-content">
          {vacancyTitle(vacancy)}
        </span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="First name"
          value={form.firstName}
          onChange={update("firstName")}
          error={errors.firstName}
          autoComplete="given-name"
          required
        />
        <Field
          label="Last name"
          value={form.lastName}
          onChange={update("lastName")}
          error={errors.lastName}
          autoComplete="family-name"
          required
        />
      </div>

      <Field
        label="Email address"
        type="email"
        value={form.email}
        onChange={update("email")}
        error={errors.email}
        autoComplete="email"
        required
      />

      <Field
        label="Phone number"
        type="tel"
        value={form.phone}
        onChange={update("phone")}
        error={errors.phone}
        autoComplete="tel"
        placeholder="+234 800 000 0000"
      />

      {resumeMode === "upload" ? (
        <ResumeUpload
          value={form.resumeUrl}
          fileName={resumeFileName}
          uploading={upload.isPending}
          disabled={busy}
          onSelect={handleResumeFile}
          onRemove={removeResume}
          onUseLink={switchToLink}
        />
      ) : (
        <div className="space-y-1">
          <Field
            label="Resume link"
            type="url"
            value={form.resumeUrl}
            onChange={update("resumeUrl")}
            error={errors.resumeUrl}
            placeholder="https://drive.google.com/..."
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-base-content/50">
              Optional. Paste a link to your resume, portfolio, or LinkedIn.
            </p>
            {canUpload && (
              <button
                type="button"
                onClick={switchToUpload}
                className="link link-primary text-xs"
              >
                Upload a file instead
              </button>
            )}
          </div>
        </div>
      )}

      <div className="divider my-0" />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button type="button" onClick={onDone} className="btn btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="btn btn-primary">
          {mutation.isPending ? (
            <>
              <span className="loading loading-spinner loading-sm" />
              Submitting
            </>
          ) : upload.isPending ? (
            <>
              <span className="loading loading-spinner loading-sm" />
              Uploading resume
            </>
          ) : (
            <>
              Submit application
              <ArrowRight className="size-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
}

function Field({
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  autoComplete,
  required,
}: FieldProps) {
  return (
    <label className="block w-full">
      <span className="mb-1.5 block text-sm font-medium text-base-content/80">
        {label}
        {required && <span className="text-primary"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className={`input input-bordered w-full ${error ? "input-error" : ""}`}
      />
      {error && <span className="mt-1 block text-xs text-error">{error}</span>}
    </label>
  );
}
