import { useEffect, useRef } from "react";
import type { Topic } from "./citizen-store";
import type { Conversation } from "./resident-dialogue";

export function ConversationPanel({ conversation, plain, setPlain, choose, close }: {
  conversation: Conversation;
  plain: boolean;
  setPlain: (plain: boolean) => void;
  choose: (topic: Topic) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  function dismiss() {
    dialog.current?.close();
    close();
  }

  return (
    <dialog ref={dialog} className="district-dialogue" aria-labelledby="conversation-name" onCancel={(event) => {
      event.preventDefault();
      dismiss();
    }}>
      <header>
        <h2 id="conversation-name">{conversation.name}</h2>
        <p>{conversation.occupation}</p>
      </header>
      <p className="district-dialogue-line" aria-live="polite">
        {plain ? (conversation.line.plain ?? conversation.line.original) : conversation.line.original}
      </p>
      {conversation.line.plain && <button className="dialogue-language" type="button" aria-pressed={plain}
        onClick={() => setPlain(!plain)}>Simplified English</button>}
      <div className="dialogue-choices">
        {conversation.choices.map(({ id, label }) => (
          <button key={id} type="button" disabled={conversation.saving} onClick={() => choose(id)}>{label}</button>
        ))}
      </div>
      {conversation.saveNote && <p role="status">{conversation.saveNote}</p>}
      <button type="button" className="dialogue-close" onClick={dismiss}>End conversation</button>
    </dialog>
  );
}
