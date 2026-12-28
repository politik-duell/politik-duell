import { useEffect, useId, useRef } from 'react'

/**
 * Selbst gehostetes 22-Sekunden-Erklärvideo im Stimmzettel-Dialog:
 * ohne YouTube/Vimeo-Embed, ohne Cookies und ohne Tracking.
 */
export function ErklaerVideoDialog({ offen, onSchliessen }: { offen: boolean; onSchliessen: () => void }) {
  const titelId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (offen) {
      if (!dialog.open) dialog.showModal()
      const video = videoRef.current
      if (video) {
        video.currentTime = 0
        void video.play().catch(() => {
          // Falls der Browser Autoplay trotz Klick blockiert, bleibt der native Play-Button nutzbar.
        })
      }
    } else if (dialog.open) {
      videoRef.current?.pause()
      dialog.close()
    }
  }, [offen])

  function schliessen() {
    videoRef.current?.pause()
    onSchliessen()
  }

  return (
    <dialog
      ref={dialogRef}
      className="video-dialog stimmzettel"
      aria-labelledby={titelId}
      onCancel={(e) => {
        e.preventDefault()
        schliessen()
      }}
      onClick={(e) => {
        // Klick auf den abgedunkelten Hintergrund außerhalb der Karte schließt den Dialog.
        if (e.target === dialogRef.current) schliessen()
      }}
    >
      <div className="video-dialog-kopf">
        <div className="video-dialog-titel-wrap">
          <h2 id={titelId} className="video-dialog-titel">
            So funktioniert Politik-Duell
          </h2>
          <span className="video-dialog-dauer">22 Sek.</span>
        </div>
        <button
          type="button"
          className="video-dialog-schliessen"
          onClick={schliessen}
          aria-label="Erklärvideo schließen"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div className="video-dialog-buehne">
        {offen && (
          <video
            ref={videoRef}
            className="video-dialog-player"
            controls
            playsInline
            preload="metadata"
            poster="/video/erklaervideo-poster.jpg"
            width={720}
            height={1280}
          >
            <source src="/video/erklaervideo.mp4" type="video/mp4" />
            Dein Browser unterstützt kein HTML5-Video.
          </video>
        )}
      </div>
    </dialog>
  )
}
