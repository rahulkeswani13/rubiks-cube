import { useState } from "react";
import type { ShareCard } from "./card";
import { renderShareCard } from "./card";
import { canCopyImage, copyImage, downloadPng, shareFiles, siteUrl, xPostUrl } from "./share";

export function ShareButton({
  label,
  text,
  card,
}: {
  label: string;
  text: () => string;
  card: () => ShareCard;
}) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  async function onShare() {
    setNote("");
    const nextText = text();
    const image = await renderShareCard(card());
    const file = new File([image], "cube.png", { type: "image/png" });
    const url = siteUrl();
    try {
      if (await shareFiles(file, nextText, url)) {
        setOpen(false);
        return;
      }
    } catch {
      setOpen(false);
      return;
    }
    setMessage(nextText);
    setBlob(image);
    setOpen(true);
  }

  return (
    <div className="share-menu">
      <button type="button" onClick={() => void onShare()}>
        {label}
      </button>
      {open && blob ? (
        <div className="share-panel" role="menu">
          <a href={xPostUrl(message, siteUrl())} target="_blank" rel="noreferrer">
            Post on X
          </a>
          {canCopyImage() ? (
            <button
              type="button"
              onClick={() => {
                void copyImage(blob).then(
                  () => setNote("Image copied."),
                  () => setNote("Could not copy the image."),
                );
              }}
            >
              Copy image
            </button>
          ) : null}
          <button type="button" onClick={() => downloadPng(blob)}>
            Download PNG
          </button>
          {note ? <p>{note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
