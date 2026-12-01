import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import LocalSelect from "@/components/inputs/LocalSelect";
import SimpleTextArea from "@/components/inputs/SimpleTextArea";
import type { CreateOfferPayload } from "@/api/recruitmentApi";
import type { Candidate } from "./types";
import { FileCheck2 } from "lucide-react";

interface CreateOfferModalProps {
  candidate: Candidate | null;
  isOpen: boolean;
  onClose: () => void;
  onCreateOffer: (payload: CreateOfferPayload) => Promise<any>;
  isPending?: boolean;
}

interface OfferFormValues {
  salaryAmount: string;
  salaryCurrency: string;
  salaryPeriod: "hourly" | "weekly" | "monthly" | "annual";
  startDate: string;
  expiresAt: string;
  terms: string;
}

const CURRENCIES = ["NGN", "USD", "GBP", "EUR"];
const PERIODS: Array<{ value: OfferFormValues["salaryPeriod"]; label: string }> =
  [
    { value: "monthly", label: "Monthly" },
    { value: "annual", label: "Annual" },
    { value: "weekly", label: "Weekly" },
    { value: "hourly", label: "Hourly" },
  ];

const DEFAULT_VALUES: OfferFormValues = {
  salaryAmount: "",
  salaryCurrency: "NGN",
  salaryPeriod: "monthly",
  startDate: "",
  expiresAt: "",
  terms: "",
};

export default function CreateOfferModal({
  candidate,
  isOpen,
  onClose,
  onCreateOffer,
  isPending = false,
}: CreateOfferModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const methods = useForm<OfferFormValues>({
    mode: "onSubmit",
    defaultValues: DEFAULT_VALUES,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (isOpen) {
      reset(DEFAULT_VALUES);
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen, reset]);

  const busy = isPending || isSubmitting;

  const onSubmit = async (values: OfferFormValues) => {
    if (!candidate) return;
    try {
      await onCreateOffer({
        applicationId: candidate.id,
        salaryAmount: Number(values.salaryAmount),
        salaryCurrency: values.salaryCurrency,
        salaryPeriod: values.salaryPeriod,
        startDate: values.startDate,
        expiresAt: values.expiresAt,
        ...(values.terms.trim() ? { terms: values.terms.trim() } : {}),
      });
      reset(DEFAULT_VALUES);
      onClose();
    } catch {
      // keep modal open on API failure
    }
  };

  return (
    <Modal
      ref={modalRef}
      title={
        <div className="flex items-center gap-2">
          <FileCheck2 className="size-4 text-primary" />
          <span>Create Employment Offer</span>
        </div>
      }
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {candidate && (
            <div className="rounded-xl bg-base-200/50 border border-base-200 px-3.5 py-2.5 text-sm">
              <p className="font-semibold text-base-content capitalize">
                {candidate.name}
              </p>
              <p className="text-xs text-base-content/75">
                {candidate.role} · Moving from {candidate.stage} to Offer
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SimpleInput
              label="Salary amount"
              type="number"
              min="0"
              step="any"
              required
              placeholder="e.g. 250000"
              disabled={busy}
              {...register("salaryAmount", {
                required: "Salary amount is required",
                validate: (val) =>
                  Number(val) >= 0 || "Salary amount must be non-negative",
              })}
            />
            <LocalSelect
              label="Currency"
              disabled={busy}
              {...register("salaryCurrency")}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </LocalSelect>
            <LocalSelect
              label="Period"
              disabled={busy}
              {...register("salaryPeriod")}
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </LocalSelect>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SimpleInput
              label="Start date"
              type="date"
              required
              disabled={busy}
              {...register("startDate", {
                required: "Start date is required",
              })}
            />
            <SimpleInput
              label="Offer expires at"
              type="date"
              required
              disabled={busy}
              {...register("expiresAt", {
                required: "Expiration date is required",
              })}
            />
          </div>

          <SimpleTextArea
            label="Offer terms (optional)"
            rows={3}
            placeholder="Probation period, benefits, work schedule, or additional conditions..."
            disabled={busy}
            {...register("terms")}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="btn btn-sm btn-ghost rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !candidate}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5"
            >
              {busy ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <FileCheck2 className="size-3.5" />
              )}
              <span>{busy ? "Creating offer..." : "Create offer"}</span>
            </button>
          </div>
        </form>
      </FormProvider>
    </Modal>
  );
}
