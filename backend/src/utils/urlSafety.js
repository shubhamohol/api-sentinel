
import dns from "node:dns/promises";
import net from "node:net";
import ipaddr from "ipaddr.js";

// Check whether an IP address is publicly routable.
function isPublicAddress(address) {
  try {
    const parsedAddress = ipaddr.process(address);

    return parsedAddress.range() === "unicast";
  } catch {
    return false;
  }
}

// Validate a URL before our monitoring engine sends a request.
export async function validateMonitorTarget(rawUrl) {
  if (
    typeof rawUrl !== "string" ||
    rawUrl.length > 2048
  ) {
    throw new Error("Invalid or oversized URL");
  }

  let target;

  try {
    target = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }

  // Allow only HTTP and HTTPS.
  if (!["http:", "https:"].includes(target.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  // Reject URLs containing embedded credentials.
  if (target.username || target.password) {
    throw new Error("URLs must not contain credentials");
  }

  const hostname = target.hostname
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "")
    .toLowerCase();

  // Reject local and internal hostnames.
  const blockedSuffixes = [
    ".localhost",
    ".local",
    ".internal",
    ".test",
    ".invalid",
    ".example",
  ];

  if (
    hostname === "localhost" ||
    !hostname.includes(".") ||
    blockedSuffixes.some((suffix) => hostname.endsWith(suffix))
  ) {
    throw new Error("Local and internal hostnames are not allowed");
  }

  let resolvedAddresses;

  try {
    if (net.isIP(hostname)) {
      resolvedAddresses = [
        {
          address: hostname,
          family: net.isIP(hostname),
        },
      ];
    } else {
      resolvedAddresses = await dns.lookup(hostname, {
        all: true,
        verbatim: true,
      });
    }
  } catch {
    throw new Error("Unable to resolve the destination hostname");
  }

  if (resolvedAddresses.length === 0) {
    throw new Error("Destination hostname has no valid IP address");
  }

  // Reject the hostname if ANY resolved address is unsafe.
  for (const result of resolvedAddresses) {
    if (!isPublicAddress(result.address)) {
      throw new Error(
        "Private, loopback or reserved IP addresses are not allowed"
      );
    }
  }

  // Return approved DNS results for the HTTP client.
  return {
    url: target,
    hostname,
    addresses: resolvedAddresses,
  };
}
