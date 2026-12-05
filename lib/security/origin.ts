function getTrustedRequestHost(request: Request): string | null {
  const hostHeader = request.headers.get("host")?.trim().toLowerCase() || "";
  if (!hostHeader) return null;

  try {
    const parsedUrl = new URL(request.url);
    const urlHost = parsedUrl.host.toLowerCase();
    // Require Host header to match request.url host when request.url is valid;
    // never trust unvalidated X-Forwarded-Host headers.
    if (urlHost && urlHost !== hostHeader) {
      return null;
    }
    return hostHeader;
  } catch {
    return hostHeader;
  }
}

export function assertSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site" || fetchSite === "none") {
    return false;
  }

  const expectedHost = getTrustedRequestHost(request);
  if (!expectedHost) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
        return false;
      }
      return originUrl.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refererUrl = new URL(referer);
      if (refererUrl.protocol !== "http:" && refererUrl.protocol !== "https:") {
        return false;
      }
      return refererUrl.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  // Reject mutation requests when both Origin and Referer are absent
  return false;
}
