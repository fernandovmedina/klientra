"use client";

import { useCallback, useEffect, useState } from "react";
import { listClients, remainingOf, type Client } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { NewClientModal } from "./new-client-modal";
import { PaymentModal } from "./payment-modal";

type Row = { client: Client; remaining: number };

/** Primero quienes deben, en orden alfabético; los liquidados al final. */
function toRows(clients: Client[]): Row[] {
  const { compare } = new Intl.Collator("es", { sensitivity: "base" });
  return clients
    .map((client) => ({ client, remaining: remainingOf(client) }))
    .sort(
      (a, b) =>
        Number(a.remaining === 0) - Number(b.remaining === 0) ||
        compare(a.client.name, b.client.name),
    );
}

export function App() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<Client | null>(null);

  const refresh = useCallback(
    () =>
      listClients().then(
        (clients) => {
          setRows(toRows(clients));
          setLoadFailed(false);
        },
        () => setLoadFailed(true),
      ),
    [],
  );

  useEffect(() => {
    void refresh();
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(console.error);
    }
  }, [refresh]);

  async function onClientAdded() {
    await refresh();
    // Pide que el sistema no borre los datos cuando falte espacio.
    void navigator.storage?.persist?.().catch(() => {});
  }

  const owed = rows?.reduce((sum, row) => sum + row.remaining, 0) ?? 0;

  return (
    <>
      <header className="mx-auto w-full max-w-lg px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-4">
        <h1 className="text-3xl font-bold tracking-tight">Clientes</h1>
        {rows !== null && rows.length > 0 && (
          <p className="mt-1 text-muted">
            Por cobrar:{" "}
            <span className="font-semibold text-ink tabular-nums">
              {formatMoney(owed)}
            </span>
          </p>
        )}
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-5 pb-[calc(env(safe-area-inset-bottom)+7rem)]">
        {loadFailed && (
          <p role="alert" className="py-4 text-danger">
            No se pudieron leer los datos guardados. Cierra la app y vuelve a
            abrirla.
          </p>
        )}
        {rows?.length === 0 && (
          <p className="pt-16 text-center text-lg text-muted">
            Aún no tienes clientes. Toca el botón + para agregar el primero.
          </p>
        )}
        <ul className="divide-y divide-line">
          {rows?.map(({ client, remaining }) => (
            <li
              key={client.id}
              className="[contain-intrinsic-size:auto_4rem] [content-visibility:auto]"
            >
              <button
                type="button"
                disabled={remaining === 0}
                onClick={() => setPaying(client)}
                className="flex min-h-16 w-full items-center justify-between gap-4 py-3 text-left text-lg enabled:active:bg-line"
              >
                <span className="min-w-0 break-words font-medium">
                  {client.name}
                </span>
                {remaining === 0 ? (
                  <span className="shrink-0 text-base text-accent">
                    Liquidado
                  </span>
                ) : (
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatMoney(remaining)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </main>

      <nav
        aria-label="Acciones"
        className="fixed inset-x-0 bottom-0 flex justify-center border-t border-line bg-surface pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]"
      >
        <button
          type="button"
          aria-label="Agregar cliente"
          onClick={() => setAdding(true)}
          className="grid size-14 place-items-center rounded-full bg-accent text-on-accent active:opacity-80"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </nav>

      {adding && (
        <NewClientModal
          onSaved={onClientAdded}
          onClose={() => setAdding(false)}
        />
      )}
      {paying && (
        <PaymentModal
          client={paying}
          onSaved={refresh}
          onClose={() => setPaying(null)}
        />
      )}
    </>
  );
}
