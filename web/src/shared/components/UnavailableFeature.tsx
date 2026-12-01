import { Alert } from "./Alert";

export function UnavailableFeature({ title }: { title: string }) {
  return (
    <section className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-gray-900">{title}</h1>
      <Alert tone="info">Este recurso ainda não está disponível nesta versão.</Alert>
    </section>
  );
}
