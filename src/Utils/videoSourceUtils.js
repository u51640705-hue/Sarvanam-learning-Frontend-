// Detects the video source/platform from a URL.
// Returns one of: "youtube", "vimeo", "googledrive", "direct", "unknown".
export function detectVideoSource(url) {
  if (!url || typeof url !== "string") return "unknown";
  const trimmed = url.trim();
  if (!trimmed) return "unknown";

  const lower = trimmed.toLowerCase();

  // Google Drive patterns
  if (
    lower.includes("drive.google.com") ||
    lower.includes("docs.google.com/file")
  ) {
    return "googledrive";
  }

  // YouTube patterns
  if (
    lower.includes("youtube.com") ||
    lower.includes("youtube-nocookie.com") ||
    lower.includes("youtu.be")
  ) {
    return "youtube";
  }

  // Vimeo patterns
  if (lower.includes("vimeo.com")) {
    return "vimeo";
  }

  // Direct video file extension
  const videoExtensions = [
    ".mp4",
    ".webm",
    ".ogg",
    ".mov",
    ".avi",
    ".mkv",
    ".flv",
    ".wmv",
  ];
  const pathname = new URL(trimmed).pathname.toLowerCase();
  if (videoExtensions.some((ext) => pathname.endsWith(ext))) {
    return "direct";
  }

  // If it looks like a direct media URL from Cloudinary or similar
  if (
    lower.includes("cloudinary.com") ||
    lower.includes(".mp4") ||
    lower.includes(".webm")
  ) {
    return "direct";
  }

  return "unknown";
}

// Extracts the Google Drive file ID from a sharing URL.
// Supports: /file/d/ID/view, /open?id=ID, /file/d/ID/edit
export function extractGoogleDriveFileId(url) {
  if (!url) return null;

  // Pattern: /file/d/FILE_ID/...
  const matchD = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (matchD) return matchD[1];

  // Pattern: ?id=FILE_ID or &id=FILE_ID
  const matchId = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (matchId) return matchId[1];

  return null;
}

// Converts a URL to an embeddable/preview form suitable for iframe rendering.
// - Google Drive: /file/d/ID/view -> /file/d/ID/preview
// - YouTube: watch?v=ID or youtu.be/ID -> /embed/ID
// - Vimeo: /ID -> player.vimeo.com/video/ID
// - Direct: returns as-is
export function getEmbedUrl(url) {
  if (!url) return url;

  const source = detectVideoSource(url);

  switch (source) {
    case "googledrive": {
      const fileId = extractGoogleDriveFileId(url);
      if (fileId) {
        return `https://drive.google.com/file/d/${fileId}/preview`;
      }
      return url;
    }

    case "youtube": {
      let videoId = null;

      // youtu.be/ID
      const matchShort = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
      if (matchShort) {
        videoId = matchShort[1];
      } else {
        // youtube.com/watch?v=ID or youtube.com/embed/ID
        try {
          const parsed = new URL(url);
          videoId =
            parsed.searchParams.get("v") ||
            (parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})/) ||
              [])[1];
        } catch {}
      }

      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
      return url;
    }

    case "vimeo": {
      const match = url.match(/vimeo\.com\/(?:\d+)/);
      if (match) {
        const id = match[0].split("/").pop();
        return `https://player.vimeo.com/video/${id}`;
      }
      return url;
    }

    default:
      return url;
  }
}

// Returns true if the URL should be rendered in an iframe rather than a <video> element.
export function isIframeSource(url) {
  const source = detectVideoSource(url);
  return source === "youtube" || source === "vimeo" || source === "googledrive";
}

// Returns a human-readable label for the video source.
export function getSourceLabel(url) {
  const source = detectVideoSource(url);
  const labels = {
    youtube: "YouTube",
    vimeo: "Vimeo",
    googledrive: "Google Drive",
    direct: "Direct Link",
    unknown: "Unknown",
  };
  return labels[source] || labels.unknown;
}
