import { Surface, Button } from "@/component/ui/Primitives";

export function LoadError({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
      <p className="font-semibold text-[#C58D16]">{title}</p>
      <p className="mt-1 text-sm text-[#777777]">{message}</p>
      <Button variant="primary" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </Surface>
  );
}