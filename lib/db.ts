// IndexedDB nativo, sin librerías. Cada cliente es un registro con sus abonos dentro,
// así que registrar un abono solo reescribe a ese cliente.

export type Payment = { amount: number; at: number };

export type Client = {
  id: number;
  name: string;
  /** Centavos. */
  total: number;
  payments: Payment[];
  createdAt: number;
};

export const remainingOf = (client: Client) =>
  client.payments.reduce((rest, payment) => rest - payment.amount, client.total);

const STORE = "clients";
let connection: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("klientra", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, {
        keyPath: "id",
        autoIncrement: true,
      });
    };
    request.onsuccess = () => {
      const db = request.result;
      // El sistema puede cerrar la conexión en segundo plano; se reabre al usarla.
      db.onclose = () => {
        connection = null;
      };
      db.onversionchange = () => {
        db.close();
        connection = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    connection = null;
    throw error;
  });
  return connection;
}

/** Ejecuta una escritura y resuelve solo cuando ya quedó guardada en disco. */
async function write(run: (store: IDBObjectStore) => void): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite", { durability: "strict" });
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("No se pudo guardar"));
    run(tx.objectStore(STORE));
  });
}

export async function listClients(): Promise<Client[]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function addClient(name: string, total: number, deposit: number) {
  const now = Date.now();
  const client: Omit<Client, "id"> = {
    name,
    total,
    payments: deposit > 0 ? [{ amount: deposit, at: now }] : [],
    createdAt: now,
  };
  return write((store) => store.add(client));
}

/** Lee y escribe en la misma transacción para no pisar otro cambio; null cancela. */
function updateClient(id: number, change: (client: Client) => Client | null) {
  return write((store) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const client: Client | undefined = request.result;
      const updated = client ? change(client) : null;
      if (updated) store.put(updated);
      else store.transaction.abort();
    };
  });
}

export function addPayment(id: number, amount: number) {
  return updateClient(id, (client) =>
    amount > 0 && amount <= remainingOf(client)
      ? {
          ...client,
          payments: [...client.payments, { amount, at: Date.now() }],
        }
      : null,
  );
}

/** Suma una venta nueva a lo que el cliente ya debía. */
export function addDebt(id: number, amount: number) {
  return updateClient(id, (client) => {
    const total = client.total + amount;
    return amount > 0 && Number.isSafeInteger(total)
      ? { ...client, total }
      : null;
  });
}
