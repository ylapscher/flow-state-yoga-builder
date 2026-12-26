import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function Loading() {
  return <p role="status" className="p-16 text-center text-muted-foreground">Loading…</p>;
}

export function Message({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{body}</p>
      {onRetry
        ? <Button className="mt-6" onClick={onRetry}>Try again</Button>
        : <Button className="mt-6" asChild><Link to="/build">Build a flow</Link></Button>}
    </div>
  );
}
