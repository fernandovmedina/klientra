"use client";

import { useState } from "react";
import { addPayment, remainingOf, type Client } from "@/lib/db";
import { formatMoney, parseMoney } from "@/lib/money";
import { amountError, MoneyField, Remaining } from "./fields";
import { Modal } from "./modal";

type Props = {
  client: Client;
  onSaved: () => Promise<void>;
  onClose: () => void;
};

export function PaymentModal({ client, onSaved, onClose }: Props) {
  const [text, setText] = useState("");
  const owed = remainingOf(client);
  const amount = parseMoney(text);
  const error = amountError(text, amount, owed);

  return (
    <Modal
      title={client.name}
      submitLabel="Abonar"
      canSubmit={Boolean(amount) && !error}
      onClose={onClose}
      onSubmit={async () => {
        await addPayment(client.id, amount ?? 0);
        await onSaved();
      }}
    >
      <p className="-mt-3 text-muted">Debe {formatMoney(owed)}</p>
      <MoneyField
        label="Monto del abono"
        value={text}
        onChange={setText}
        error={error}
      />
      <Remaining cents={error ? owed : owed - (amount ?? 0)} />
    </Modal>
  );
}
