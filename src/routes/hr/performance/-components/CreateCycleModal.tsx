import { useEffect, useRef, useState } from "react";
import Modal, { type ModalHandle } from "@/components/DialogModal";
import SimpleInput from "@/components/inputs/SimpleInput";
import { useCreatePerformanceCycle } from "@/api/performanceApi";
import { extract_message } from "@/helpers/errors";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";

interface CreateCycleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (cycleId?: string) => void;
}

export default function CreateCycleModal({
  isOpen,
  onClose,
  onCreated,
}: CreateCycleModalProps) {
  const modalRef = useRef<ModalHandle>(null);
  const createCycle = useCreatePerformanceCycle();

  const today = new Date().toISOString().slice(0, 10);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.open();
    } else {
      modalRef.current?.close();
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createCycle.isPending) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Please enter a cycle name.");
      return;
    }

    try {
      const created = await toast
        .promise(
          createCycle.mutateAsync({
            name: trimmedName,
            startDate,
            endDate,
            dueDate,
          }),
          {
            loading: "Creating review cycle...",
            success: "Review cycle created",
            error: (error) => extract_message(error),
          },
        )
        .unwrap();

      setName("");
      setStartDate(today);
      setEndDate(today);
      setDueDate(today);
      onCreated?.(created?.id);
      onClose();
    } catch {
      // Error toast is handled by toast.promise
    }
  };

  return (
    <Modal
      ref={modalRef}
      title="Create Review Cycle"
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-base-content/75 -mt-1">
          Define a performance review cycle so goals and appraisals can be tracked.
        </p>

        <SimpleInput
          label="Cycle name"
          placeholder="e.g. Q4 2026"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={createCycle.isPending}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SimpleInput
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            disabled={createCycle.isPending}
            required
          />
          <SimpleInput
            label="End date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={createCycle.isPending}
            required
          />
          <SimpleInput
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={createCycle.isPending}
            required
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-base-200">
          <button
            type="button"
            onClick={onClose}
            disabled={createCycle.isPending}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createCycle.isPending}
            className="btn btn-sm bg-primary text-white hover:bg-primary/90 border-0 rounded-xl px-5 gap-1.5 shadow-sm shadow-primary/20"
          >
            <CalendarPlus className="size-3.5" />
            <span>{createCycle.isPending ? "Creating..." : "Create cycle"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
